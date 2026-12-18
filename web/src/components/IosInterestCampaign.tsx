import { useState } from "react";
import {
  useIosInterest,
  type IosInterestSource,
} from "../hooks/useIosInterest";
import { colors as c } from "../styles/theme";

export function IosInterestCampaign({ source }: { source: IosInterestSource }) {
  const { answer, recordResponse } = useIosInterest();

  const [showConfirmation, setShowConfirmation] = useState(false);

  // Wait for the saved response before showing a prompt on page load.
  if (answer === undefined) return null;
  const confirmed = answer === source && (showConfirmation || source === "popup");
  if (answer && !confirmed) return null;

  return (
    <section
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
          {source === "popup" && (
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
            onClick={() => {
              setShowConfirmation(true);
              recordResponse(source);
            }}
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
              onClick={() => recordResponse("not-interested")}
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
