import {
  getAnalytics,
  logEvent,
  logScreenView,
} from "@react-native-firebase/analytics";
import { Platform } from "react-native";

type AnalyticsEvents = {
  scanner_opened: undefined;

  scan_success: {
    series_id: string;
    minifigure_id: string;
  };

  scan_unknown: {
    unknown_scan_code: string;
  };

  series_viewed: {
    series_id: string;
  };

  minifigure_added: {
    series_id: string;
    minifigure_id: string;
  };

  minifigure_removed: {
    series_id: string;
    minifigure_id: string;
  };

  collection_completed: {
    series_id: string;
  };

  catalog_refresh: {
    result: "success" | "failure" | "skipped";
  };

  application_update_opened: {
    update_id: string;
  };

  app_share_tap: {
    source: "more";
  };

  app_review_requested: {
    source: "home";
    session_count: number;
    usage_seconds: number;
  };
};

export type AnalyticsEventName = keyof AnalyticsEvents;

function isSupported(): boolean {
  return Platform.OS === "android" || Platform.OS === "ios";
}

export async function trackEvent<T extends AnalyticsEventName>(
  eventName: T,
  ...args: AnalyticsEvents[T] extends undefined
    ? [params?: undefined]
    : [params: AnalyticsEvents[T]]
): Promise<void> {
  if (!isSupported()) return;

  try {
    await logEvent(getAnalytics(), eventName, args[0] ?? {});

    if (__DEV__) {
      console.log("[Analytics]", eventName, args[0] ?? {});
    }
  } catch (error) {
    if (__DEV__) {
      console.warn("[Analytics] Event failed:", eventName, error);
    }
  }
}

export async function trackScreen(screenName: string): Promise<void> {
  if (!isSupported()) return;

  try {
    await logScreenView(getAnalytics(), {
      screen_name: screenName,
      screen_class: screenName,
    });

    if (__DEV__) {
      console.log("[Analytics] Screen:", screenName);
    }
  } catch (error) {
    if (__DEV__) {
      console.warn("[Analytics] Screen tracking failed:", screenName, error);
    }
  }
}
