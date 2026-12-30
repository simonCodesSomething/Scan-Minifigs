export const ANALYTICS_CONFIG = {
  // Global analytics switch.
  enabled: true,

  // Enable console logging during development.
  debugEnabled: __DEV__,

  provider: "ga4",

  measurementId: "G-JJGDCD4FEV",

  scriptUrl: "https://www.googletagmanager.com/gtag/js",

  // Page views will be managed through Expo Router.
  automaticPageViews: false,

  events: {
    pageView: "page_view",
    viewSeries: "view_series",
    viewMinifigure: "view_minifigure",
    downloadAppClick: "download_app_click",
    supportClick: "support_click",

    iosInterestImpression: "ios_interest_impression",
    iosInterestClick: "ios_interest_click",
    iosInterestDismiss: "ios_interest_dismiss",

    webShareAction: "web_share_action",
    affiliateClick: "affiliate_click",

    // Web scanner analytics
    webScannerClick: "web_scanner_click",
    webScannerOpen: "web_scanner_open",
    webScannerStart: "web_scanner_start",
    webScannerError: "web_scanner_error",
    webScanSuccess: "web_scan_success",
    webScanUnknown: "web_scan_unknown",
    webCollectionAdd: "web_collection_add",
    webCollectionRemove: "web_collection_remove",
    webCollectionView: "web_collection_view",
    webCollectionClear: "web_collection_clear",
  },

  consentDefaults: {
    analytics_storage: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  },
} as const;

export type AnalyticsEvent = keyof typeof ANALYTICS_CONFIG.events;

// Resolve once per document so the tag config and all events use the same mode.
function analyticsMode() {
  if (typeof window === "undefined") return "console";

  const { origin, search } = window.location;
  if (origin === "https://dev.scanminifigsapp.com") {
    const key = "scan-minifigs.ga-debug";
    const flag = new URLSearchParams(search).get("ga_debug");
    try {
      if (flag === "1") window.sessionStorage.setItem(key, "1");
      if (flag === "0") window.sessionStorage.removeItem(key);
      return window.sessionStorage.getItem(key) === "1" ? "debug" : "console";
    } catch {
      return flag === "1" ? "debug" : "console";
    }
  }

  if (
    !__DEV__ &&
    (origin === "https://scanminifigsapp.com" ||
      origin === "https://www.scanminifigsapp.com")
  ) {
    return "production";
  }
  return "console";
}

export const ANALYTICS_MODE = analyticsMode();
export const DEBUG_COOKIE_PREFIX = "smdebug";

export function isAnalyticsEnabled(): boolean {
  return (
    ANALYTICS_CONFIG.enabled &&
    ANALYTICS_MODE !== "console" &&
    /^G-[A-Z0-9]+$/.test(ANALYTICS_CONFIG.measurementId)
  );
}

export function getAnalyticsScriptUrl(): string {
  return (
    `${ANALYTICS_CONFIG.scriptUrl}` +
    `?id=${encodeURIComponent(ANALYTICS_CONFIG.measurementId)}`
  );
}

export function getAnalyticsEvent(event: AnalyticsEvent): string {
  return ANALYTICS_CONFIG.events[event];
}
