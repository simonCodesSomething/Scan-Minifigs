import * as Application from "expo-application";
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { AppState, Linking, Platform } from "react-native";

import { getInstallationIdentity } from "./installationService";

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const SUPABASE_PUBLISHABLE_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

export const NOTIFICATION_CHANNEL_ID = "catalog-updates";

const CACHE_KEY = "scan_minifigs_push_registration_v1";
const RETRY_KEY = "scan_minifigs_push_registration_retry_v1";

const REGISTRATION_SYNC_INTERVAL = 24 * 60 * 60 * 1000;
const RECOVERY_RETRY_MIN = 15 * 60 * 1000;
const RECOVERY_WAIT_MS = 60_000;
const REQUEST_TIMEOUT_MS = 25_000;
const MAX_RETRY = 24 * 60 * 60 * 1000;

type Registration = {
  installationId: string;
  token: string;
  enabled: boolean;
  appVersion: string | null;
};

type Cache = Registration & {
  lastSyncedAt: number;
};

type Retry = Registration & {
  attempts: number;
  nextRetryAt: number;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SECRET_PATTERN = /^[0-9a-f]{64}$/;
const RECOVERY_TYPE = "push_token_recovery";

Notifications.setNotificationHandler({
  handleNotification: async (notification) => {
    const recovery = notification.request.content.data?.type === RECOVERY_TYPE;
    return {
      shouldShowBanner: !recovery,
      shouldShowList: !recovery,
      shouldPlaySound: !recovery,
      shouldSetBadge: false,
    };
  },
});

async function postRegistration(
  body: Record<string, unknown>,
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(`${SUPABASE_URL}/functions/v1/register-push-token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_PUBLISHABLE_KEY,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
}

type Identity = Awaited<ReturnType<typeof getInstallationIdentity>>;

// Only listen during a foreground recovery initiated by this installation.
// Buffer early messages in memory; never persist or log their secrets.
async function recoverOwnership(
  identity: Identity,
  token: string,
): Promise<void> {
  if (AppState.currentState !== "active") {
    throw new Error("Recovery requires the foreground.");
  }

  let cancelled = false;
  let expectedId: string | null = null;
  const buffered = new Map<string, string>();
  let resolveChallenge: (value: string | null) => void = () => {};
  const received = new Promise<string | null>((resolve) => {
    resolveChallenge = resolve;
  });
  const cancel = () => {
    cancelled = true;
    resolveChallenge(null);
  };
  const timeout = setTimeout(cancel, RECOVERY_WAIT_MS);
  const appStateSubscription = AppState.addEventListener("change", (state) => {
    if (state !== "active") cancel();
  });
  const notificationSubscription =
    Notifications.addNotificationReceivedListener((notification) => {
      if (cancelled || AppState.currentState !== "active") return;
      const data = notification.request.content.data;
      if (
        data?.type !== RECOVERY_TYPE ||
        data.installationId !== identity.installationId ||
        typeof data.challengeId !== "string" ||
        !UUID_PATTERN.test(data.challengeId) ||
        typeof data.recoverySecret !== "string" ||
        !SECRET_PATTERN.test(data.recoverySecret)
      )
        return;

      if (expectedId !== null) {
        if (data.challengeId === expectedId) {
          resolveChallenge(data.recoverySecret);
        }
      } else if (buffered.size < 16 && !buffered.has(data.challengeId)) {
        buffered.set(data.challengeId, data.recoverySecret);
      }
    });

  try {
    if (AppState.currentState !== "active") cancel();
    if (cancelled) throw new Error("Recovery cancelled.");
    const response = await postRegistration({
      action: "request_recovery",
      installation_id: identity.installationId,
      installation_secret: identity.installationSecret,
      expo_push_token: token,
    });
    if (response.status !== 202) {
      throw new Error(`Recovery request failed (${response.status})`);
    }
    const result = await response.json();
    if (
      result?.success !== true ||
      typeof result.challenge_id !== "string" ||
      !UUID_PATTERN.test(result.challenge_id) ||
      typeof result.expires_at !== "string" ||
      !Number.isFinite(Date.parse(result.expires_at))
    )
      throw new Error("Invalid recovery response.");

    if (cancelled) throw new Error("Recovery cancelled.");
    expectedId = result.challenge_id;
    const earlySecret = buffered.get(result.challenge_id);
    buffered.clear();
    if (earlySecret) resolveChallenge(earlySecret);

    const recoverySecret = await received;
    if (!recoverySecret || cancelled || AppState.currentState !== "active") {
      throw new Error("Recovery challenge not received in the foreground.");
    }

    const verification = await postRegistration({
      action: "verify_recovery",
      installation_id: identity.installationId,
      installation_secret: identity.installationSecret,
      challenge_id: expectedId,
      recovery_secret: recoverySecret,
    });
    if (!verification.ok) {
      throw new Error(`Recovery verification failed (${verification.status})`);
    }
    const verified = await verification.json();
    if (verified?.success !== true)
      throw new Error("Invalid verification response.");
    console.log("[Notifications] Token ownership recovered.");
  } finally {
    clearTimeout(timeout);
    notificationSubscription.remove();
    appStateSubscription.remove();
    buffered.clear();
    cancel();
  }
}

// Load SecureStore only when registration needs it.
// Never initialize SecureStore at the module level.
async function getSecureStore() {
  const SecureStore = await import("expo-secure-store");

  const available = await SecureStore.isAvailableAsync();

  if (!available) {
    throw new Error("SecureStore is unavailable.");
  }

  return SecureStore;
}

async function read<T>(key: string): Promise<T | null> {
  const SecureStore = await getSecureStore();

  const value = await SecureStore.getItemAsync(key);

  return value ? (JSON.parse(value) as T) : null;
}

async function write(key: string, value: unknown): Promise<void> {
  const SecureStore = await getSecureStore();

  await SecureStore.setItemAsync(key, JSON.stringify(value));
}

async function remove(key: string): Promise<void> {
  const SecureStore = await getSecureStore();

  await SecureStore.deleteItemAsync(key);
}

function same(a: Registration | null, b: Registration): boolean {
  return (
    !!a &&
    a.installationId === b.installationId &&
    a.token === b.token &&
    a.enabled === b.enabled &&
    a.appVersion === b.appVersion
  );
}

function supported(): boolean {
  return (
    Device.isDevice && (Platform.OS === "android" || Platform.OS === "ios")
  );
}

async function permissionGranted(): Promise<boolean> {
  if (!supported()) {
    return false;
  }

  const permission = await Notifications.getPermissionsAsync();

  return (
    permission.granted ||
    permission.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL
  );
}

// Read native notification settings only.
// Never synchronize user preferences with Supabase.
export async function getNotificationSettingsStatus(): Promise<boolean | null> {
  try {
    if (!supported()) {
      return null;
    }

    if (!(await permissionGranted())) {
      return false;
    }

    if (Platform.OS === "android") {
      const channel = await Notifications.getNotificationChannelAsync(
        NOTIFICATION_CHANNEL_ID,
      );

      if (!channel) {
        return null;
      }

      return channel.importance !== Notifications.AndroidImportance.NONE;
    }

    return true;
  } catch (error) {
    console.warn(
      "[Notifications] Unable to read notification settings.",
      error instanceof Error ? error.message : "Unknown error",
    );

    return null;
  }
}

// Open the native notification settings.
export async function openNotificationSettings(): Promise<void> {
  if (Platform.OS === "android" && Application.applicationId) {
    const packageExtra = {
      key: "android.provider.extra.APP_PACKAGE",
      value: Application.applicationId,
    };

    // Open channel-specific settings when available.
    try {
      if (
        (await permissionGranted()) &&
        (await Notifications.getNotificationChannelAsync(
          NOTIFICATION_CHANNEL_ID,
        ))
      ) {
        await Linking.sendIntent(
          "android.settings.CHANNEL_NOTIFICATION_SETTINGS",
          [
            packageExtra,
            {
              key: "android.provider.extra.CHANNEL_ID",
              value: NOTIFICATION_CHANNEL_ID,
            },
          ],
        );

        return;
      }
    } catch {
      // Fall back to application notification settings.
    }

    try {
      await Linking.sendIntent("android.settings.APP_NOTIFICATION_SETTINGS", [
        packageExtra,
      ]);

      return;
    } catch {
      // Fall back to general application settings.
    }
  }

  await Linking.openSettings();
}

// Synchronize the device registration.
// Native notification preferences do not affect enabled.
async function syncPushToken(token: string): Promise<boolean> {
  const enabled = true;

  const identity = await getInstallationIdentity();

  const target: Registration = {
    installationId: identity.installationId,
    token,
    enabled,
    appVersion:
      Application.nativeApplicationVersion ??
      Constants.expoConfig?.version ??
      null,
  };

  const now = Date.now();

  const cache = await read<Cache>(CACHE_KEY);
  const retry = await read<Retry>(RETRY_KEY);

  // Avoid unnecessary Supabase requests.
  if (
    !retry &&
    cache &&
    same(cache, target) &&
    Number.isFinite(cache.lastSyncedAt) &&
    now >= cache.lastSyncedAt &&
    now - cache.lastSyncedAt < REGISTRATION_SYNC_INTERVAL
  ) {
    console.log(
      "[Notifications] Registration is current. Skipping Supabase sync.",
    );

    return true;
  }

  // Respect the persisted registration retry cooldown.
  if (
    retry &&
    same(retry, target) &&
    Number.isFinite(retry.nextRetryAt) &&
    now < retry.nextRetryAt &&
    retry.nextRetryAt - now <= MAX_RETRY
  ) {
    console.log("[Notifications] Registration retry deferred.");

    return false;
  }

  const previousAttempts =
    retry && same(retry, target) && Number.isFinite(retry.attempts)
      ? Math.max(0, retry.attempts)
      : 0;

  const attempts = Math.min(previousAttempts + 1, 10);

  const retryDelay = Math.min(5 * 60 * 1000 * 2 ** (attempts - 1), MAX_RETRY);

  // Persist the retry state before sending the request.
  await write(RETRY_KEY, {
    ...target,
    attempts,
    nextRetryAt: now + retryDelay,
  });

  try {
    const registrationBody = {
      installation_id: identity.installationId,
      installation_secret: identity.installationSecret,
      expo_push_token: token,
      platform: Platform.OS,
      enabled,
      app_version: target.appVersion,
    };

    let response = await postRegistration(registrationBody);

    if (response.status === 409) {
      const conflict = await response.json();
      if (
        conflict?.reason !== "token_ownership_conflict" ||
        conflict?.recovery_required !== true
      )
        throw new Error("Registration conflict.");

      // Honor the server's per-token recovery cooldown even if delivery fails.
      // Retry is persisted before requesting any challenge.
      await write(RETRY_KEY, {
        ...target,
        attempts,
        nextRetryAt:
          Date.now() + Math.max(retryDelay, RECOVERY_RETRY_MIN + 5000),
      });

      if (!(await permissionGranted()) || AppState.currentState !== "active") {
        throw new Error("Recovery requires foreground notification access.");
      }

      await recoverOwnership(identity, token);

      // Ownership transfer updates updated_at; wait out the registration throttle.
      await new Promise<void>((resolve) => setTimeout(resolve, 5500));
      if (AppState.currentState !== "active") {
        throw new Error("Registration metadata sync deferred.");
      }
      response = await postRegistration(registrationBody);
    }

    if (!response.ok) {
      throw new Error(`Registration failed (${response.status})`);
    }

    await write(CACHE_KEY, {
      ...target,
      lastSyncedAt: Date.now(),
    });

    await remove(RETRY_KEY);

    console.log("[Notifications] Device registered with Supabase.");

    return true;
  } catch (error) {
    console.warn(
      "[Notifications] Sync failed; retry pending.",
      error instanceof Error ? error.message : "Unknown error",
    );

    return false;
  }
}

async function performRegistration(allowPermissionPrompt: boolean): Promise<string | null> {
  try {
    if (!supported()) {
      return null;
    }

    // Verify native secure storage before attempting
    // to access or create the installation identity.
    await getSecureStore();

    const identity = await getInstallationIdentity();

    const cache = await read<Cache>(CACHE_KEY);
    const retry = await read<Retry>(RETRY_KEY);

    const knownToken =
      retry?.installationId === identity.installationId
        ? retry.token
        : cache?.installationId === identity.installationId
          ? cache.token
          : null;

    if (Platform.OS === "android") {
      // Existing channels retain user-selected settings.
      await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNEL_ID, {
        name: "Catalog Updates",
        description: "Updates about new sets, minifigures and scanning codes.",
        importance: Notifications.AndroidImportance.DEFAULT,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#208AEF",
      });
    }

    let granted = await permissionGranted();

    // Do not repeatedly prompt registered devices
    // when native notifications have been disabled.
    if (!granted && !knownToken && allowPermissionPrompt) {
      const current = await Notifications.getPermissionsAsync();

      if (current.canAskAgain) {
        await Notifications.requestPermissionsAsync();
      }

      granted = await permissionGranted();
    }

    // Existing registrations remain enabled.
    // Android or iOS controls notification visibility.
    let token = knownToken;

    if (granted) {
      const projectId =
        Constants.expoConfig?.extra?.eas?.projectId ??
        Constants.easConfig?.projectId;

      if (!projectId) {
        throw new Error("EAS project ID missing.");
      }

      token = (
        await Notifications.getExpoPushTokenAsync({
          projectId,
        })
      ).data;
    }

    if (!token) {
      return null;
    }

    const registered = await syncPushToken(token);

    return registered ? token : null;
  } catch (error) {
    // Notification registration is optional.
    // Never allow a registration failure to block app startup.
    const message = error instanceof Error ? error.message : "Unknown error";

    console.warn("[Notifications] Registration skipped:", message);

    return null;
  }
}

// Prevent concurrent registration attempts.
let registrationPromise: Promise<string | null> | null = null;

export function registerForPushNotifications(
  { allowPermissionPrompt = true }: { allowPermissionPrompt?: boolean } = {},
): Promise<string | null> {
  if (!registrationPromise) {
    registrationPromise = performRegistration(allowPermissionPrompt).finally(() => {
      registrationPromise = null;
    });
  }

  return registrationPromise;
}
