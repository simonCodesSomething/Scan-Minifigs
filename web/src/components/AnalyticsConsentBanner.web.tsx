
import { usePathname } from "expo-router";
import type { CSSProperties } from "react";
import {
    useAnalyticsConsent,
} from "./AnalyticsConsent.web";

import {
    ANALYTICS_CONFIG,
    ANALYTICS_MODE,
} from "../config/analytics";

const styles: Record<string, CSSProperties> = {
  container: {
    position: "fixed",
    bottom: 16,
    left: 16,
    right: 16,
    zIndex: 10000,
    display: "flex",
    justifyContent: "center",
    pointerEvents: "none",
  },

  banner: {
    width: "100%",
    maxWidth: 640,
    maxHeight: "calc(100dvh - 32px)",
    overflowY: "auto",
    boxSizing: "border-box",
    padding: 20,
    backgroundColor: "#0E2842",
    border: "1px solid #284864",
    borderRadius: 16,
    boxShadow: "0 8px 32px rgba(0, 0, 0, 0.4)",
    fontFamily: "inherit",
    pointerEvents: "auto",
  },

  heading: {
    margin: "0 0 12px",
    color: "#F1F5F9",
    fontSize: 20,
    fontWeight: 700,
    lineHeight: 1.4,
  },

  description: {
    margin: "0 0 12px",
    color: "#AFC4DB",
    fontSize: 14,
    lineHeight: 1.65,
  },

  preference: {
    margin: "0 0 12px",
    color: "#F1F5F9",
    fontSize: 13,
    lineHeight: 1.5,
  },

  privacyLink: {
    display: "inline-block",
    marginBottom: 16,
    color: "#7CC6FA",
    fontSize: 14,
    fontWeight: 600,
    textDecoration: "underline",
  },

  actions: {
    display: "flex",
    flexWrap: "wrap",
    gap: 12,
  },

  button: {
    flex: "1 1 120px",
    minHeight: 44,
    padding: "12px 16px",
    border: "1px solid #7CC6FA",
    borderRadius: 10,
    backgroundColor: "#7CC6FA",
    color: "#061426",
    fontFamily: "inherit",
    fontSize: 14,
    fontWeight: 700,
    cursor: "pointer",
  },

  cancelButton: {
    display: "block",
    margin: "16px auto 0",
    padding: "8px 12px",
    border: "none",
    backgroundColor: "transparent",
    color: "#7CC6FA",
    fontFamily: "inherit",
    fontSize: 14,
    textDecoration: "underline",
    cursor: "pointer",
  },

  previewLabel: {
    margin: "12px 0 0",
    color: "#AFC4DB",
    fontSize: 11,
    textAlign: "center",
  },
};

export default function AnalyticsConsentBanner() {
  const pathname = usePathname();

  const isPrivacyPolicyPage =
    pathname.replace(/\/+$/, "") === "/privacy-policy";
const {
  preference,
  consentReady,
  showConsentBanner,
  preferencesOpen,
  acceptAnalytics,
  declineAnalytics,
  closePreferences,
} = useAnalyticsConsent();

  const previewEnabled =
    __DEV__ && ANALYTICS_CONFIG.debugEnabled;

  // Do not show the consent banner in production
  // while analytics is globally disabled.
  if (
    !ANALYTICS_CONFIG.enabled &&
    !previewEnabled
  ) {
    return null;
  }

// Allow visitors to read the privacy policy
// without the consent banner obstructing content.
if (
  !consentReady ||
  !showConsentBanner ||
  (isPrivacyPolicyPage && !preferencesOpen)
) {
  return null;
}

  const hasExistingPreference =
    preference !== "unknown";

  return (
    <div style={styles.container}>
      <section
        role="region"
        aria-labelledby="analytics-consent-heading"
        aria-describedby="analytics-consent-description"
        style={styles.banner}
      >
        <h2
          id="analytics-consent-heading"
          style={styles.heading}
        >
          {hasExistingPreference
            ? "Analytics preferences"
            : "Your privacy matters"}
        </h2>

        <p
          id="analytics-consent-description"
          style={styles.description}
        >
          We use optional analytics cookies to
          understand how visitors use Scan-Minifigs
          and improve the website. You can accept
          or decline analytics without affecting
          website functionality.
        </p>

        {hasExistingPreference && (
          <p style={styles.preference}>
            Current preference:{" "}
            <strong>
              {preference === "granted"
                ? "Accepted"
                : "Declined"}
            </strong>
          </p>
        )}

        <a
          href="/privacy-policy/"
          style={styles.privacyLink}
        >
          Privacy Policy
        </a>

        <div style={styles.actions}>
          <button
            type="button"
            style={styles.button}
            onClick={declineAnalytics}
          >
            Decline
          </button>

          <button
            type="button"
            style={styles.button}
            onClick={acceptAnalytics}
          >
            Accept
          </button>
        </div>

        {hasExistingPreference && (
          <button
            type="button"
            style={styles.cancelButton}
            onClick={closePreferences}
          >
            Cancel
          </button>
        )}

        {ANALYTICS_MODE !== "production" && (
          <p style={styles.previewLabel}>
            {ANALYTICS_MODE === "debug"
              ? "GA4 DebugView testing · Analytics consent required"
              : "Development preview only — analytics collection disabled"}
          </p>
        )}
      </section>
    </div>
  );
}
