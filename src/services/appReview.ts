import { trackEvent } from "@/services/analytics";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as StoreReview from "expo-store-review";
import { AppState, Platform } from "react-native";

const STORAGE_KEY = "@scanminifigs_review_v1";

const MIN_SESSIONS = 3;
const MIN_USAGE_MINUTES = 5;
const MIN_APP_AGE_DAYS = 3;
const REVIEW_COOLDOWN_DAYS = 90;

const DAY_MS = 24 * 60 * 60 * 1000;
const SESSION_GAP_MS = 30 * 60 * 1000;
const CHECKPOINT_MS = 15 * 1000;

type ReviewState = {
  firstSeenAt: number;
  sessionCount: number;
  foregroundMs: number;
  lastActiveAt: number | null;
  lastRequestAt: number | null;
};

let requestInProgress = false;
let writeQueue: Promise<void> = Promise.resolve();

function serialize<T>(task: () => Promise<T>): Promise<T> {
  const result = writeQueue.then(task);

  writeQueue = result.then(
    () => undefined,
    () => undefined,
  );

  return result;
}

async function readReviewState(): Promise<ReviewState> {
  const stored = await AsyncStorage.getItem(STORAGE_KEY);
  const now = Date.now();

  const previous = stored ? JSON.parse(stored) : {};

  // Preserve the previous installation's age and review cooldown.
  return {
    firstSeenAt: previous.firstSeenAt ?? previous.firstScanAt ?? now,

    sessionCount: previous.sessionCount ?? 0,
    foregroundMs: previous.foregroundMs ?? 0,
    lastActiveAt: previous.lastActiveAt ?? null,
    lastRequestAt: previous.lastRequestAt ?? null,
  };
}

async function saveReviewState(state: ReviewState) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

/**
 * Start tracking app usage from the root layout.
 * Returns a cleanup function for the root effect.
 */
export function startAppReviewUsageTracking(): () => void {
  if (Platform.OS !== "android" && Platform.OS !== "ios") {
    return () => {};
  }

  let lastTick: number | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;

  const beginSession = () => {
    const now = Date.now();

    void serialize(async () => {
      const state = await readReviewState();

      const isNewSession =
        state.lastActiveAt === null ||
        now - state.lastActiveAt >= SESSION_GAP_MS;

      if (isNewSession) {
        state.sessionCount += 1;
      }

      state.lastActiveAt = now;

      await saveReviewState(state);
    }).catch((error) => {
      console.warn("[AppReview] Session tracking failed:", error);
    });
  };

  const checkpoint = () => {
    if (lastTick === null) return;

    const now = Date.now();

    // Prevent suspended timers or clock changes from inflating usage.
    const elapsed = Math.max(0, Math.min(now - lastTick, CHECKPOINT_MS * 2));

    lastTick = now;

    void serialize(async () => {
      const state = await readReviewState();

      state.foregroundMs += elapsed;
      state.lastActiveAt = now;

      await saveReviewState(state);
    }).catch((error) => {
      console.warn("[AppReview] Usage tracking failed:", error);
    });
  };

  const startTracking = () => {
    if (lastTick !== null) return;

    lastTick = Date.now();

    beginSession();

    timer = setInterval(checkpoint, CHECKPOINT_MS);
  };

  const stopTracking = () => {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }

    checkpoint();
    lastTick = null;
  };

  if (AppState.currentState === "active") {
    startTracking();
  }

  const subscription = AppState.addEventListener("change", (nextState) => {
    if (nextState === "active") {
      startTracking();
    } else {
      stopTracking();
    }
  });

  return () => {
    stopTracking();
    subscription.remove();
  };
}

/**
 * Request a native review only when Home remains focused
 * and the user has accumulated sufficient app usage.
 */
export async function maybeRequestAppReview(
  canRequest: () => boolean,
): Promise<void> {
  if (requestInProgress) return;

  if (!canRequest() || AppState.currentState !== "active") {
    return;
  }

  requestInProgress = true;

  try {
    const available = await StoreReview.isAvailableAsync();

    if (!available) return;

    const reservation = await serialize(async () => {
      if (!canRequest() || AppState.currentState !== "active") {
        return null;
      }

      const state = await readReviewState();
      const now = Date.now();

      const enoughSessions = state.sessionCount >= MIN_SESSIONS;

      const enoughUsage = state.foregroundMs >= MIN_USAGE_MINUTES * 60 * 1000;

      const oldEnough = now - state.firstSeenAt >= MIN_APP_AGE_DAYS * DAY_MS;

      const cooldownPassed =
        state.lastRequestAt === null ||
        now - state.lastRequestAt >= REVIEW_COOLDOWN_DAYS * DAY_MS;

      if (__DEV__) {
        console.log("[AppReview] Eligibility:", {
          sessions: state.sessionCount,
          usageMinutes: state.foregroundMs / 60000,
          enoughSessions,
          enoughUsage,
          oldEnough,
          cooldownPassed,
        });
      }

      if (!enoughSessions || !enoughUsage || !oldEnough || !cooldownPassed) {
        return null;
      }

      const previousRequestAt = state.lastRequestAt;

      // Persist the cooldown before calling the native API.
      state.lastRequestAt = now;

      await saveReviewState(state);

      return {
        requestedAt: now,
        previousRequestAt,
        sessionCount: state.sessionCount,
        foregroundMs: state.foregroundMs,
      };
    });

    if (!reservation) return;

    // Home may have lost focus while storage was being updated.
    if (!canRequest() || AppState.currentState !== "active") {
      await serialize(async () => {
        const state = await readReviewState();

        if (state.lastRequestAt === reservation.requestedAt) {
          state.lastRequestAt = reservation.previousRequestAt;
          await saveReviewState(state);
        }
      });

      return;
    }

    void trackEvent("app_review_requested", {
      source: "home",
      session_count: reservation.sessionCount,
      usage_seconds: Math.floor(reservation.foregroundMs / 1000),
    });

    await StoreReview.requestReview();

    console.log("[AppReview] Native review requested");
  } catch (error) {
    console.warn("[AppReview] Review request failed:", error);
  } finally {
    requestInProgress = false;
  }
}
