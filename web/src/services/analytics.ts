import { useSyncExternalStore } from "react";

import {
    ANALYTICS_CONFIG,
    ANALYTICS_MODE,
    getAnalyticsEvent,
    isAnalyticsEnabled,
    type AnalyticsEvent,
} from "../config/analytics";

export type AnalyticsParameters = Record<
  string,
  string | number | boolean | undefined
>;

// Explicit context for actions originating on a series detail page.
export type SeriesConversionContext = {
  set_number: string;
  cta_placement: "series_hero" | "series_footer";
};

export type GoogleAnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
};

let analyticsConsentGranted = false;
let analyticsInitialized = false;

type AnalyticsListener = () => void;

const analyticsListeners = new Set<AnalyticsListener>();

function notifyAnalyticsListeners(): void {
  for (const listener of analyticsListeners) {
    listener();
  }
}

export function subscribeToAnalytics(listener: AnalyticsListener): () => void {
  analyticsListeners.add(listener);

  return () => {
    analyticsListeners.delete(listener);
  };
}

export function getAnalyticsWindow(): GoogleAnalyticsWindow | undefined {
  if (typeof window === "undefined") {
    return undefined;
  }

  return window as GoogleAnalyticsWindow;
}

export function setAnalyticsConsent(granted: boolean): void {
  if (analyticsConsentGranted === granted) {
    return;
  }

  analyticsConsentGranted = granted;

  notifyAnalyticsListeners();
}

export function hasAnalyticsConsent(): boolean {
  return analyticsConsentGranted;
}

export function setAnalyticsInitialized(initialized: boolean): void {
  if (analyticsInitialized === initialized) {
    return;
  }

  analyticsInitialized = initialized;

  notifyAnalyticsListeners();
}

export function isAnalyticsInitialized(): boolean {
  return analyticsInitialized;
}

export function canTrackAnalytics(): boolean {
  return (
    isAnalyticsEnabled() &&
    analyticsConsentGranted &&
    analyticsInitialized &&
    typeof window !== "undefined"
  );
}

// Static rendering must never report
// analytics as ready.
function getServerAnalyticsSnapshot(): boolean {
  return false;
}

// Local previews can log immediately. DebugView and production wait for consent and the tag.
function eventReady() {
  return ANALYTICS_MODE === "console" || canTrackAnalytics();
}

export function useAnalyticsReady(): boolean {
  return useSyncExternalStore(
    subscribeToAnalytics,
    eventReady,
    getServerAnalyticsSnapshot,
  );
}

export function trackEvent(
  event: AnalyticsEvent,
  parameters: AnalyticsParameters = {},
): void {
  const eventName = getAnalyticsEvent(event);

  const sanitizedParameters = Object.fromEntries(
    Object.entries(parameters).filter(([, value]) => value !== undefined),
  );

  if (ANALYTICS_CONFIG.debugEnabled || ANALYTICS_MODE === "console") {
    console.log(`[Analytics] ${eventName}`, sanitizedParameters);
  }

  // Never send events without consent
  // and a successfully initialized analytics tag.
  if (!canTrackAnalytics()) {
    return;
  }

  const analyticsWindow = getAnalyticsWindow();

  if (typeof analyticsWindow?.gtag !== "function") {
    return;
  }

  try {
    analyticsWindow.gtag("event", eventName, {
      ...sanitizedParameters,
      ...(ANALYTICS_MODE === "debug" && { debug_mode: true }),
      send_to: ANALYTICS_CONFIG.measurementId,
    });
  } catch (error) {
    console.warn(`[Analytics] Failed to track ${eventName}`, error);
  }
}
