
import { useEffect, useRef, useState } from "react";

import {
    ADS_CONFIG,
    getAdPlacement,
    isAdEnabled,
    isAdPreviewEnabled,
    type AdPlacement,
} from "../config/ads";

import { useAdConsent } from "./AdConsent.web";

type AdBannerProps = {
  placement: AdPlacement;
};

type AdSenseWindow = Window & {
  adsbygoogle?: Record<string, unknown>[];
};

type AdStatus =
  | "pending"
  | "filled"
  | "unfilled"
  | "unfill-optimized"
  | "error";

export default function AdBanner({
  placement,
}: AdBannerProps) {
  const config = getAdPlacement(placement);

  const { consentReady } = useAdConsent();

  const previewEnabled =
    isAdPreviewEnabled(placement);

  const liveEnabled =
    isAdEnabled(placement) && consentReady;

  const adRef = useRef<HTMLModElement | null>(null);

  const [adStatus, setAdStatus] =
    useState<AdStatus>("pending");

  useEffect(() => {
    if (!liveEnabled || typeof window === "undefined") {
      return;
    }

    const adElement = adRef.current;

    if (!adElement) {
      return;
    }

    let resizeObserver: ResizeObserver | undefined;

    // Monitor the advertisement fill status.
    const updateAdStatus = () => {
      const status =
        adElement.getAttribute("data-ad-status");

      switch (status) {
        case "filled":
          setAdStatus("filled");
          break;

        case "unfilled":
          setAdStatus("unfilled");
          break;

        case "unfill-optimized":
          setAdStatus("unfill-optimized");
          break;

        default:
          break;
      }
    };

    const statusObserver = new MutationObserver(
      updateAdStatus,
    );

    statusObserver.observe(adElement, {
      attributes: true,
      attributeFilter: ["data-ad-status"],
    });

    updateAdStatus();

    const initializeAd = () => {
      // Prevent duplicate initialization.
      if (
        adElement.dataset.adInitialized === "true" ||
        adElement.hasAttribute("data-adsbygoogle-status")
      ) {
        resizeObserver?.disconnect();
        return;
      }

      // Responsive advertisements require
      // a measurable container width.
      if (adElement.getBoundingClientRect().width <= 0) {
        return;
      }

      adElement.dataset.adInitialized = "true";

      try {
        const adWindow = window as AdSenseWindow;

        adWindow.adsbygoogle =
          adWindow.adsbygoogle || [];

        adWindow.adsbygoogle.push({});
      } catch (error) {
        setAdStatus("error");

        console.warn(
          `[AdSense] Failed to initialize ${placement}`,
          error,
        );
      } finally {
        resizeObserver?.disconnect();
      }
    };

    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(initializeAd);

      resizeObserver.observe(adElement);
    }

    initializeAd();

    return () => {
      resizeObserver?.disconnect();
      statusObserver.disconnect();
    };
  }, [liveEnabled, placement]);

  // Do not reserve space for disabled placements.
  if (!previewEnabled && !liveEnabled) {
    return null;
  }

  // Collapse unsuccessful advertisement containers.
  // Preserve Google-optimized ad spaces.
  const collapsed =
    !previewEnabled &&
    (
      adStatus === "unfilled" ||
      adStatus === "error"
    );

  const showLabel =
    previewEnabled ||
    adStatus === "filled" ||
    adStatus === "unfill-optimized";

  return (
    <div
      style={{
        display: collapsed ? "none" : "block",
        width: "100%",
        boxSizing: "border-box",
        margin: "24px 0",
      }}
      data-ad-placement={placement}
    >
      {showLabel && (
        <div
          style={{
            color: "#AFC4DB",
            fontSize: 11,
            textAlign: "center",
            marginBottom: 8,
            letterSpacing: 0.5,
          }}
        >
          {config.label}
        </div>
      )}

      {previewEnabled ? (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            width: "100%",
            minHeight: 100,
            padding: 16,
            boxSizing: "border-box",
            border: "1px dashed #284864",
            borderRadius: 12,
            backgroundColor: "#0E2842",
            color: "#AFC4DB",
            gap: 6,
          }}
        >
          <span
            style={{
              fontSize: 14,
              fontWeight: 600,
            }}
          >
            AdSense Banner
          </span>

          <span style={{ fontSize: 12 }}>
            {placement}
          </span>

          <span
            style={{
              fontSize: 11,
              opacity: 0.7,
            }}
          >
            Development preview only
          </span>
        </div>
      ) : (
        <ins
          key={placement}
          ref={adRef}
          className="adsbygoogle"
          style={{
            display: "block",
            width: "100%",
          }}
          data-ad-client={ADS_CONFIG.publisherId}
          data-ad-slot={config.slotId}
          data-ad-format={config.format}
          data-full-width-responsive={
            config.fullWidthResponsive
              ? "true"
              : "false"
          }
        />
      )}
    </div>
  );
}
