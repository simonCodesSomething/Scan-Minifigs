
import { useEffect } from "react";

import {
    ANALYTICS_CONFIG,
    ANALYTICS_MODE,
    DEBUG_COOKIE_PREFIX,
    getAnalyticsScriptUrl,
    isAnalyticsEnabled,
} from "../config/analytics";

import {
    getAnalyticsWindow,
    hasAnalyticsConsent,
    setAnalyticsInitialized,
} from "../services/analytics";

import {
    useAnalyticsConsent,
} from "./AnalyticsConsent.web";

const SCRIPT_ID = "scan-minifigs-analytics";

const DISABLE_KEY =
  `ga-disable-${ANALYTICS_CONFIG.measurementId}` as const;

type AnalyticsWindow = Window & {
  [key: `ga-disable-${string}`]: boolean | undefined;
};

let tagConfigured = false;
let tagLoaded = false;

function setCollectionDisabled(
  disabled: boolean,
): void {
  if (typeof window === "undefined") {
    return;
  }

  (window as unknown as AnalyticsWindow)[DISABLE_KEY] =
    disabled;
}

function clearAnalyticsCookies(): void {
  if (typeof document === "undefined") {
    return;
  }

  const cookieNames = document.cookie
    .split(";")
    .map((cookie) =>
      cookie.trim().split("=")[0],
    )
    .filter(
      (name) => ANALYTICS_MODE === "debug"
        ? name.startsWith(DEBUG_COOKIE_PREFIX)
        : name === "_ga" ||
        name.startsWith("_ga_") ||
        name === "_gid" ||
        name === "_gat" ||
        name.startsWith("_gat_"),
    );

  const hostname = window.location.hostname;

  const domains = new Set([
    hostname,
    `.${hostname}`,
    ...(ANALYTICS_MODE === "debug" ? [] : ["scanminifigsapp.com", ".scanminifigsapp.com"]),
  ]);

  for (const name of cookieNames) {
    const expiredCookie =
      `${name}=; Max-Age=0; path=/`;

    document.cookie = expiredCookie;

    for (const domain of domains) {
      document.cookie =
        `${expiredCookie}; domain=${domain}`;
    }
  }
}

export default function AnalyticsScript() {
  const {
    consentReady,
    analyticsAllowed,
  } = useAnalyticsConsent();

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      typeof document === "undefined"
    ) {
      return;
    }

    if (!isAnalyticsEnabled()) {
      setCollectionDisabled(true);
      setAnalyticsInitialized(false);
      return;
    }

    if (!consentReady) {
      setCollectionDisabled(true);
      return;
    }

    const analyticsWindow =
      getAnalyticsWindow();

    if (!analyticsWindow) {
      return;
    }

    // Disable collection when consent is denied
    // or previously granted consent is withdrawn.
    if (!analyticsAllowed) {
      setCollectionDisabled(true);
      setAnalyticsInitialized(false);

      if (tagConfigured) {
        analyticsWindow.gtag?.(
          "consent",
          "update",
          ANALYTICS_CONFIG.consentDefaults,
        );
      }

      clearAnalyticsCookies();

      return;
    }

    // Analytics consent has been granted.
    setCollectionDisabled(false);

    analyticsWindow.dataLayer =
      analyticsWindow.dataLayer || [];

    if (!analyticsWindow.gtag) {
      analyticsWindow.gtag = function () {
        analyticsWindow.dataLayer?.push(
          arguments,
        );
      };
    }

    if (!tagConfigured) {
      // Establish consent defaults before
      // configuring the Google tag.
      analyticsWindow.gtag(
        "consent",
        "default",
        ANALYTICS_CONFIG.consentDefaults,
      );
    }

    // Grant analytics permission only.
    // Advertising permissions remain denied.
    analyticsWindow.gtag(
      "consent",
      "update",
      {
        ...ANALYTICS_CONFIG.consentDefaults,
        analytics_storage: "granted",
      },
    );

    // Configure the measurement destination once.
    if (!tagConfigured) {
      analyticsWindow.gtag(
        "js",
        new Date(),
      );

      analyticsWindow.gtag(
        "config",
        ANALYTICS_CONFIG.measurementId,
        {
          ...(ANALYTICS_MODE === "debug" && {
            debug_mode: true,
            cookie_domain: window.location.hostname,
            cookie_prefix: DEBUG_COOKIE_PREFIX,
          }),
          send_page_view:
            ANALYTICS_CONFIG.automaticPageViews,

          allow_google_signals: false,

          allow_ad_personalization_signals:
            false,
        },
      );

      tagConfigured = true;
    }

    // Reuse the initialized tag if consent
    // is granted again during the same visit.
    if (tagLoaded) {
      setAnalyticsInitialized(true);
      return;
    }

    // Prevent duplicate script insertion.
    if (document.getElementById(SCRIPT_ID)) {
      return;
    }

    const script =
      document.createElement("script");

    script.id = SCRIPT_ID;
    script.async = true;
    script.src = getAnalyticsScriptUrl();

    script.onload = () => {
      tagLoaded = true;

      // Consent may have changed while
      // the script was loading.
      const stillAllowed =
        hasAnalyticsConsent() &&
        isAnalyticsEnabled();

      setCollectionDisabled(!stillAllowed);
      setAnalyticsInitialized(stillAllowed);

      console.info(
        "[Analytics] Google tag loaded",
      );
    };

    script.onerror = () => {
      tagLoaded = false;

      setCollectionDisabled(true);
      setAnalyticsInitialized(false);

      script.remove();

      console.warn(
        "[Analytics] Google tag failed to load",
      );
    };

    document.head.appendChild(script);
  }, [
    consentReady,
    analyticsAllowed,
  ]);

  return null;
}
