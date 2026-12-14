
import { Stack } from "expo-router";

import AdSenseScript from "../components/AdSenseScript.web";

import {
  AdConsentProvider,
} from "../components/AdConsent.web";

import "../styles/responsive.css";

export default function RootLayout() {
  return (
    <AdConsentProvider>
      {/* Centralized AdSense script loader */}

      <AdSenseScript />

      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: "#061426",
          },
        }}
      />
    </AdConsentProvider>
  );
}
