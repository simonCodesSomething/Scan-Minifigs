export const ANALYTICS_CONFIG = {
  // Global analytics switch.
  // Keep disabled until implementation,
  // Enable consent-based website analytics.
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

    // Web scanner analytics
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

export function isAnalyticsEnabled(): boolean {
  return (
    ANALYTICS_CONFIG.enabled &&
    !__DEV__ &&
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
