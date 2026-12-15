
import { Stack } from "expo-router";

import AdSenseScript from "../components/AdSenseScript.web";

import {
  AdConsentProvider,
} from "../components/AdConsent.web";

import {
  AnalyticsConsentProvider,
} from "../components/AnalyticsConsent.web";

import AnalyticsConsentBanner from "../components/AnalyticsConsentBanner.web";

import AnalyticsScript from "../components/AnalyticsScript.web";

import AnalyticsPageTracker from "../components/AnalyticsPageTracker.web";

import "../styles/responsive.css";

export default function RootLayout() {
  return (
    <AnalyticsConsentProvider>
      <AdConsentProvider>
        {/* Centralized AdSense script loader */}
        <AdSenseScript />

        {/* Centralized Google Analytics tag loader */}
        <AnalyticsScript />

        {/* Website navigation */}
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: {
              backgroundColor: "#061426",
            },
          }}
        />

        {/* Track website navigation */}
        <AnalyticsPageTracker />

        {/* Independent analytics consent banner */}
        <AnalyticsConsentBanner />
      </AdConsentProvider>
    </AnalyticsConsentProvider>
  );
}
