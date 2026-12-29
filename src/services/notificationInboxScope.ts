import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import {
  fetchNotificationInbox,
  type InboxNotification,
} from "./notificationinbox";

export const NOTIFICATION_READ_KEY =
  "@scan-minifigs/notification-inbox/read-v1";

const SCOPE_KEY = "@scan-minifigs/notification-inbox/scope-v1";

type InboxScope =
  | { mode: "all" }
  | {
      mode: "from_latest";
      id: string;
      publishedAt: string;
    }
  | {
      mode: "since_install";
      installedAt: string;
    };

function time(value: string): number {
  const result = Date.parse(value);

  if (!Number.isFinite(result)) {
    throw new Error("Invalid notification publication date.");
  }

  return result;
}

function parseScope(raw: string): InboxScope {
  const value: unknown = JSON.parse(raw);

  if (value && typeof value === "object" && "mode" in value) {
    if (value.mode === "all") {
      return { mode: "all" };
    }

    // Preserve the scope created by the earlier development build.
    if (
      value.mode === "from_latest" &&
      "id" in value &&
      typeof value.id === "string" &&
      "publishedAt" in value &&
      typeof value.publishedAt === "string"
    ) {
      time(value.publishedAt);

      return {
        mode: "from_latest",
        id: value.id,
        publishedAt: value.publishedAt,
      };
    }

    if (
      value.mode === "since_install" &&
      "installedAt" in value &&
      typeof value.installedAt === "string"
    ) {
      time(value.installedAt);

      return {
        mode: "since_install",
        installedAt: value.installedAt,
      };
    }
  }

  throw new Error("Invalid saved notification scope.");
}

async function getFreshAndroidInstallTime(): Promise<string | null> {
  if (Platform.OS !== "android") {
    return null;
  }

  const savedReadState = await AsyncStorage.getItem(NOTIFICATION_READ_KEY);

  // Preserve existing notification history.
  if (savedReadState !== null) {
    return null;
  }

  try {
    const Application = await import("expo-application");

    const [installed, updated] = await Promise.all([
      Application.getInstallationTimeAsync(),
      Application.getLastUpdateTimeAsync(),
    ]);

    const first = installed.getTime();
    const last = updated.getTime();

    if (
      Number.isFinite(first) &&
      Number.isFinite(last) &&
      first > 0 &&
      first === last
    ) {
      return installed.toISOString();
    }

    return null;
  } catch {
    // Uncertain installation metadata:
    // preserve history rather than suppressing it.
    return null;
  }
}

function applyScope(
  notifications: InboxNotification[],
  scope: InboxScope,
): InboxNotification[] {
  if (scope.mode === "all") {
    return notifications;
  }

  if (scope.mode === "since_install") {
    const installedAt = time(scope.installedAt);

    return notifications.filter(
      (item) => time(item.published_at) > installedAt,
    );
  }

  // Preserve behavior for previously initialized installations.
  const cutoff = time(scope.publishedAt);

  return notifications.filter((item) => {
    if (item.id === scope.id) {
      return true;
    }

    const published = time(item.published_at);

    return published > cutoff || (published === cutoff && item.id > scope.id);
  });
}

async function refreshForInstallation(): Promise<InboxNotification[]> {
  const notifications = await fetchNotificationInbox();
  const saved = await AsyncStorage.getItem(SCOPE_KEY);

  if (saved !== null) {
    return applyScope(notifications, parseScope(saved));
  }

  const installedAt = await getFreshAndroidInstallTime();

  const scope: InboxScope = installedAt
    ? {
        mode: "since_install",
        installedAt,
      }
    : {
        mode: "all",
      };

  // Persist the initialization only after a successful fetch.
  await AsyncStorage.setItem(SCOPE_KEY, JSON.stringify(scope));

  return applyScope(notifications, scope);
}

let inFlight: Promise<InboxNotification[]> | null = null;

export function fetchInboxForInstallation(): Promise<InboxNotification[]> {
  if (inFlight === null) {
    inFlight = refreshForInstallation().finally(() => {
      inFlight = null;
    });
  }

  return inFlight;
}
