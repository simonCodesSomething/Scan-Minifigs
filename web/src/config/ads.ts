export const ADS_CONFIG = {
  // Global advertising switch.
  // Keep disabled until AdSense approval,
  // consent configuration, and testing are complete.
  enabled: false,

  // Local development placeholder mode.
  // Does not load Google advertising scripts.
  previewEnabled: __DEV__,

  provider: "adsense",

  publisherId: "ca-pub-5794787274519836",

  scriptUrl: "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js",

  placements: {
    // Homepage
    homeUpper: {
      enabled: true,
      slotId: "6994793225",
      format: "auto",
      fullWidthResponsive: true,
      label: "Advertisement",
    },

    homeMid: {
      enabled: true,
      slotId: "1742466547",
      format: "auto",
      fullWidthResponsive: true,
      label: "Advertisement",
    },

    // Series directory
    seriesDirectoryUpper: {
      enabled: true,
      slotId: "1411294058",
      format: "auto",
      fullWidthResponsive: true,
      label: "Advertisement",
    },

    seriesDirectoryMid: {
      enabled: true,
      slotId: "3565674945",
      format: "auto",
      fullWidthResponsive: true,
      label: "Advertisement",
    },

    // Series details
    seriesDetailsUpper: {
      enabled: true,
      slotId: "5813573495",
      format: "auto",
      fullWidthResponsive: true,
      label: "Advertisement",
    },

    seriesDetailsMid: {
      enabled: true,
      slotId: "9939511605",
      format: "auto",
      fullWidthResponsive: true,
      label: "Advertisement",
    },
  },
} as const;

export type AdPlacement = keyof typeof ADS_CONFIG.placements;

export function getAdPlacement(placement: AdPlacement) {
  return ADS_CONFIG.placements[placement];
}

export function isAdEnabled(placement: AdPlacement): boolean {
  const config = getAdPlacement(placement);

  return (
    ADS_CONFIG.enabled &&
    !__DEV__ &&
    config.enabled &&
    /^\d+$/.test(config.slotId.trim())
  );
}

export function isAdPreviewEnabled(placement: AdPlacement): boolean {
  return (
    __DEV__ && ADS_CONFIG.previewEnabled && getAdPlacement(placement).enabled
  );
}

export function getAdSenseScriptUrl(): string {
  return (
    `${ADS_CONFIG.scriptUrl}` +
    `?client=${encodeURIComponent(ADS_CONFIG.publisherId)}`
  );
}
