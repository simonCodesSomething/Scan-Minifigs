
import { useEffect, useState } from "react";
import { Platform, StyleSheet, View } from "react-native";

import {
  BannerAd,
  BannerAdSize,
  TestIds,
} from "react-native-google-mobile-ads";

import { useAdsStore } from "@/store/adsStore";

type AdPlacement = "home" | "series" | "collection";

interface AdBannerProps {
  placement: AdPlacement;
}

// ---------------------------------------------------------
// SCREENSHOT MODE
// ---------------------------------------------------------

const HIDE_ADS_FOR_SCREENSHOTS = false;

// ---------------------------------------------------------
// AD RETRY CONFIGURATION
// ---------------------------------------------------------

const AD_RETRY_DELAY_MS = 60_000;
const MAX_RETRY_DELAY_MS = 300_000;

// ---------------------------------------------------------
// ADMOB UNIT IDS
// ---------------------------------------------------------

const AD_UNIT_IDS = {
  android: {
    home: "ca-app-pub-5794787274519836/7078289406",
    series: "ca-app-pub-5794787274519836/7189970045",
    collection: "ca-app-pub-5794787274519836/1595074615",
  },
  ios: {
    home: "ca-app-pub-5794787274519836/2612858416",
    series: "ca-app-pub-5794787274519836/9940684094",
    collection: "ca-app-pub-5794787274519836/1052539740",
  },
};

// ---------------------------------------------------------
// COMPONENT
// ---------------------------------------------------------

export default function AdBanner({
  placement,
}: AdBannerProps) {
  const canRequestAds = useAdsStore(
    (state) => state.canRequestAds
  );

  const sdkInitialized = useAdsStore(
    (state) => state.sdkInitialized
  );

  const [adFailed, setAdFailed] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const adsReady =
    !HIDE_ADS_FOR_SCREENSHOTS &&
    canRequestAds &&
    sdkInitialized;

  // Reset failure state when ads become available again.
  useEffect(() => {
    if (!adsReady) {
      setAdFailed(false);
      setRetryCount(0);
    }
  }, [adsReady]);

  // Recover from temporary ad-loading failures.
  // Use exponential backoff to avoid excessive requests.
  useEffect(() => {
    if (!adsReady || !adFailed) {
      return;
    }

    const retryDelay = Math.min(
      AD_RETRY_DELAY_MS * Math.pow(2, retryCount),
      MAX_RETRY_DELAY_MS
    );

    console.log(
      `[AdBanner] ${placement} retry in ${retryDelay / 1000}s`
    );

    const timeout = setTimeout(() => {
      setRetryCount((previous) => previous + 1);
      setAdFailed(false);
    }, retryDelay);

    return () => clearTimeout(timeout);
  }, [adsReady, adFailed, retryCount, placement]);

  // Log readiness changes for troubleshooting.
  useEffect(() => {
    console.log(
      `[AdBanner] ${placement} readiness:`,
      {
        canRequestAds,
        sdkInitialized,
        adsReady,
      }
    );
  }, [
    placement,
    canRequestAds,
    sdkInitialized,
    adsReady,
  ]);

  if (!adsReady || adFailed) {
    return null;
  }

  const adUnitId = __DEV__
    ? TestIds.ADAPTIVE_BANNER
    : Platform.OS === "ios"
      ? AD_UNIT_IDS.ios[placement]
      : AD_UNIT_IDS.android[placement];

  return (
    <View style={styles.container}>
      <BannerAd
        unitId={adUnitId}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        onAdLoaded={() => {
          console.log(`[AdBanner] ${placement} loaded`);
          setRetryCount(0);
          setAdFailed(false);
        }}
        onAdFailedToLoad={(error) => {
          console.warn(
            `[AdBanner] ${placement} failed:`,
            error
          );

          setAdFailed(true);
        }}
      />
    </View>
  );
}

// ---------------------------------------------------------
// STYLES
// ---------------------------------------------------------

const styles = StyleSheet.create({
  container: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0F172A",
  },
});
