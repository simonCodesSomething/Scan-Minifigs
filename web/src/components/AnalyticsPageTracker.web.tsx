
import { useEffect, useRef } from "react";

import { usePathname } from "expo-router";

import {
    trackEvent,
    useAnalyticsReady,
} from "../services/analytics";

export default function AnalyticsPageTracker() {
  const pathname = usePathname();

  const analyticsReady = useAnalyticsReady();

  const lastTrackedPath =
    useRef<string | null>(null);

  const previousPageLocation =
    useRef<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    // Wait until consent and tag initialization
    // are complete, except for development logging.
    if (!analyticsReady) {
      lastTrackedPath.current = null;
      previousPageLocation.current = null;
      return;
    }

    // Normalize trailing slashes.
    const normalizedPath =
      pathname.replace(/\/+$/, "") || "/";

    // Prevent duplicate page views caused
    // by React re-renders.
    if (
      lastTrackedPath.current === normalizedPath
    ) {
      return;
    }

    const pageLocation =
      `${window.location.origin}${normalizedPath === "/" ? "/" : normalizedPath + "/"}`;

    const pageReferrer =
      previousPageLocation.current ??
      document.referrer.split(/[?#]/)[0];

    const pageTitle = document.title;

    // Record the page view.
    trackEvent("pageView", {
      page_title: pageTitle,
      page_location: pageLocation,
      page_path: normalizedPath,
      page_referrer: pageReferrer,
    });

    // Track individual LEGO series visits.
    const seriesMatch =
      normalizedPath.match(
        /^\/series\/(\d+)$/,
      );

    if (seriesMatch) {
      trackEvent("viewSeries", {
        set_number: seriesMatch[1],
        page_location: pageLocation,
      });
    }

    lastTrackedPath.current =
      normalizedPath;

    previousPageLocation.current =
      pageLocation;
  }, [
    pathname,
    analyticsReady,
  ]);

  return null;
}
