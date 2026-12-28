import { useIsFocused } from "expo-router";
import { useCallback, useEffect, useRef } from "react";
import { trackEvent, useAnalyticsReady, type SeriesConversionContext } from "../services/analytics";

export type IosModalSource =
  | "homepage_modal"
  | "scanner_modal"
  | "series_modal"
  | "scanner_camera_modal";
type Source = IosModalSource | "homepage_inline" | "scanner_inline";

export function iosModalSource(pathname: string): IosModalSource {
  const path = pathname.replace(/\/+$/, "");
  if (path === "/scan") return "scanner_modal";
  if (path.startsWith("/series/") || path === "/series") return "series_modal";
  return "homepage_modal";
}

export function useIosInterestImpression(
  source: Source,
  { active, answered, seriesContext }: { active: boolean; answered: boolean; seriesContext?: SeriesConversionContext },
) {
  const card = useRef<HTMLElement>(null);
  const counted = useRef(false);
  const focused = useIsFocused();
  const ready = useAnalyticsReady();

  // A tap can precede the first IntersectionObserver callback.
  const countImpression = useCallback(() => {
    if (!focused || !ready || !active || counted.current || document.hidden)
      return;
    counted.current = true;
    trackEvent("iosInterestImpression", { interest_placement: source, ...seriesContext });
  }, [active, focused, ready, source, seriesContext]);

  useEffect(() => {
    if (!focused) {
      // Screens can remain mounted between visits. A popup has its own mount.
      if (source.endsWith("_inline")) counted.current = false;
      return;
    }
    // A restored response or a development reset is not a presentation.
    if (answered) counted.current = true;
    const element = card.current;
    if (!element || !active || !ready || counted.current) return;
    if (typeof IntersectionObserver === "undefined") return;

    let visible = false;
    function checkVisibility() {
      if (visible) countImpression();
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (card.current !== element) return;
        visible = entry.isIntersecting && entry.intersectionRatio >= 0.01;
        checkVisibility();
      },
      { threshold: 0.01 },
    );

    observer.observe(element);
    document.addEventListener("visibilitychange", checkVisibility);
    return () => {
      observer.takeRecords();
      observer.disconnect();
      document.removeEventListener("visibilitychange", checkVisibility);
    };
  }, [active, answered, countImpression, focused, ready, source]);

  return { card, countImpression };
}
