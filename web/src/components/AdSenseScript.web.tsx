
import { useEffect } from "react";

import {
    ADS_CONFIG,
    getAdSenseScriptUrl,
} from "../config/ads";

const SCRIPT_ID = "scan-minifigs-adsense";

export default function AdSenseScript() {
  useEffect(() => {
    // Never load Google advertising scripts
    // during local development.
    if (__DEV__) {
      return;
    }

    // Respect the global advertising switch.
    if (!ADS_CONFIG.enabled) {
      return;
    }

    // Protect static rendering.
    if (typeof document === "undefined") {
      return;
    }

    // Prevent duplicate script initialization.
    const existingScript =
      document.getElementById(SCRIPT_ID) ||
      document.querySelector(
        'script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]',
      );

    if (existingScript) {
      return;
    }

    const script = document.createElement("script");

    script.id = SCRIPT_ID;
    script.async = true;
    script.src = getAdSenseScriptUrl();
    script.crossOrigin = "anonymous";

    script.onload = () => {
      console.info("[AdSense] Script loaded");
    };

    script.onerror = () => {
      console.warn("[AdSense] Script failed to load");
    };

    document.head.appendChild(script);

    // Keep the script mounted for the lifetime
    // of the document, including route changes.
  }, []);

  return null;
}
