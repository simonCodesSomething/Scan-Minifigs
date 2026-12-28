import { useState } from "react";
import { useIosInterest } from "../hooks/useIosInterest";
import {
  useIosInterestImpression,
  type IosModalSource,
} from "../hooks/useIosInterestImpression";
import { trackEvent, type SeriesConversionContext } from "../services/analytics";
import { colors as c } from "../styles/theme";

type CampaignProps =
  | { source: "homepage" | "scanner"; hidden?: boolean }
  | { source: "popup"; modalSource: IosModalSource; continuesToScanner?: boolean; seriesContext?: SeriesConversionContext };

export function IosInterestCampaign(props: CampaignProps) {
  const { source } = props;
  const trackingSource = props.source === "popup"
    ? props.modalSource
    : `${props.source}_inline` as const;
  const hidden = props.source !== "popup" && props.hidden;
  const seriesContext = props.source === "popup" ? props.seriesContext : undefined;
  const { answer, recordResponse } = useIosInterest();

  const [showConfirmation, setShowConfirmation] = useState(false);

  const { card, countImpression } = useIosInterestImpression(
    trackingSource,
    { active: answer === null && !hidden, answered: !!answer, seriesContext },
  );

  function respond(choice: typeof source | "not-interested") {
    // Only the first successful write is a new interaction.
    if (!recordResponse(choice)) return;
    countImpression();
    const interested = choice !== "not-interested";
    if (interested) setShowConfirmation(true);
    trackEvent(interested ? "iosInterestClick" : "iosInterestDismiss", {
      interest_placement: trackingSource,
      ...seriesContext,
    });
  }

  if (hidden || answer === undefined) return null;
  const confirmed = answer === source && (showConfirmation || source === "popup");
  if (answer && !confirmed) return null;

  return (
    <section
      ref={card}
      data-ios-interest={source}
      style={{
        display: "grid",
        gap: 10,
        boxSizing: "border-box",
        maxWidth: source === "scanner" ? 380 : 456,
        margin: source === "scanner" ? "12px auto 0" : undefined,
        padding: 14,
        border: `1px solid ${c.border}`,
        borderRadius: 12,
        background: c.panel,
        color: c.text,
        fontFamily: "system-ui, sans-serif",
        fontSize: 14,
        lineHeight: 1.5,
      }}
    >
      <h2
        id={source === "popup" ? "ios-interest-title" : undefined}
        style={{ margin: 0, fontSize: 17 }}
      >
        Want Scan-Minifigs on iOS?
      </h2>
      {confirmed ? (
        <div role="status" style={{ color: c.green, fontWeight: 600 }}>
          Thanks for your interest in Scan-Minifigs for iOS and iPadOS!
          {props.source === "popup" && props.continuesToScanner !== false && (
            <div style={{ color: c.muted, fontWeight: 400 }}>Opening Web Scanner…</div>
          )}
        </div>
      ) : (
        <>
          <p style={{ margin: 0, color: c.muted }}>
            A native app for iOS and iPadOS isn’t available yet. You can use
            the web scanner in a compatible browser on your device.
          </p>
          <button
            type="button"
            onClick={() => respond(source)}
            style={{
              minHeight: 44,
              padding: "8px 12px",
              border: `1px solid ${c.blue}`,
              borderRadius: 8,
              background: c.background,
              color: c.blue,
              fontFamily: "inherit",
              fontSize: 15,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            I&apos;m interested in an iOS app
          </button>
          {source === "popup" && (
            <button
              type="button"
              onClick={() => respond("not-interested")}
              style={{
                minHeight: 44,
                border: 0,
                borderRadius: 8,
                background: "transparent",
                color: c.muted,
                font: "inherit",
                cursor: "pointer",
              }}
            >
              Not interested
            </button>
          )}
        </>
      )}
    </section>
  );
}
