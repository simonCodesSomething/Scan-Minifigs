import { useAdsStore } from "@/store/adsStore";
import {
    AdsConsent,
    AdsConsentPrivacyOptionsRequirementStatus,
    MobileAds,
} from "react-native-google-mobile-ads";

// Keep SDK initialization shared across startup and Privacy Choices.
let sdkInitializationPromise: Promise<void> | null = null;
let consentPreparationPromise: Promise<void> | null = null;
let consentQueue: Promise<void> = Promise.resolve();
let consentNeedsRetry = true;

type ConsentInfo = Awaited<ReturnType<typeof AdsConsent.getConsentInfo>>;

// UMP consent requests and forms must not overlap.
function runConsentOperation<T>(operation: () => Promise<T>): Promise<T> {
  const result = consentQueue.then(operation);
  consentQueue = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

function initializeAdsSdk(): Promise<void> {
  if (useAdsStore.getState().sdkInitialized) {
    return Promise.resolve();
  }

  if (!sdkInitializationPromise) {
    sdkInitializationPromise = Promise.resolve()
      .then(() => MobileAds().initialize())
      .then(() => {
        useAdsStore.getState().setSdkInitialized(true);
        console.log("Google Mobile Ads initialized.");
        console.log("[Ads] SDK ready.");
      })
      .catch((error) => {
        useAdsStore.getState().setSdkInitialized(false);
        console.error("Failed to initialize Google Mobile Ads:", error);
      })
      .finally(() => {
        sdkInitializationPromise = null;
      });
  }

  return sdkInitializationPromise;
}

function applyConsentInfo(info: ConsentInfo): void {
  useAdsStore.getState().setCanRequestAds(info.canRequestAds);
  console.log("[Ads] Can request ads:", info.canRequestAds);

  if (info.canRequestAds) {
    // SDK readiness is published separately. Do not hold the UMP queue.
    void initializeAdsSdk();
  }
}

async function readAndApplyConsent(): Promise<ConsentInfo> {
  try {
    const info = await AdsConsent.getConsentInfo();
    applyConsentInfo(info);
    return info;
  } catch (error) {
    // Do not request ads when consent cannot be established.
    useAdsStore.getState().setCanRequestAds(false);
    consentNeedsRetry = true;
    throw error;
  }
}

export function initializeAdsWithConsent(): Promise<void> {
  if (consentPreparationPromise) {
    return consentPreparationPromise;
  }

  consentPreparationPromise = runConsentOperation(async () => {
    try {
      const info = await AdsConsent.gatherConsent();
      consentNeedsRetry = false;
      applyConsentInfo(info);
    } catch (error) {
      consentNeedsRetry = true;
      console.warn("Failed to gather ad consent:", error);

      // A previously valid consent session may still permit ad requests.
      try {
        await readAndApplyConsent();
      } catch (consentError) {
        console.warn(
          "Failed to retrieve saved consent information:",
          consentError,
        );
      }
    }
  })
    .then(async () => {
      // If the SDK is currently initializing, preserve startup's existing
      // sequencing without blocking navigation or the consent queue.
      if (sdkInitializationPromise) {
        await sdkInitializationPromise;
      }
    })
    .finally(() => {
      consentPreparationPromise = null;
    });

  return consentPreparationPromise;
}

// Retry unsuccessful preparation when returning to the foreground.
// Successful consent outcomes (including consent not permitting ads)
// do not cause repeated consent requests on every resume.
export async function retryAdsInitializationIfNeeded(): Promise<void> {
  if (consentNeedsRetry) {
    await initializeAdsWithConsent();
    return;
  }

  const { canRequestAds, sdkInitialized } = useAdsStore.getState();
  if (canRequestAds && !sdkInitialized) {
    await initializeAdsSdk();
  }
}

export function refreshAdsPrivacyOptions(): Promise<ConsentInfo> {
  return runConsentOperation(async () => {
    try {
      await AdsConsent.requestInfoUpdate();
    } catch (error) {
      console.warn("Unable to refresh ad consent information:", error);
      consentNeedsRetry = true;
    }

    return readAndApplyConsent();
  });
}

export function manageAdsPrivacyChoices(): Promise<{
  formShown: boolean;
  consentInfo: ConsentInfo;
}> {
  return runConsentOperation(async () => {
    const info = await readAndApplyConsent();

    if (
      info.privacyOptionsRequirementStatus !==
      AdsConsentPrivacyOptionsRequirementStatus.REQUIRED
    ) {
      return { formShown: false, consentInfo: info };
    }

    // Remove existing banners while the user changes preferences.
    // Re-evaluate consent before allowing new requests.
    useAdsStore.getState().setCanRequestAds(false);

    try {
      await AdsConsent.showPrivacyOptionsForm();
    } catch (error) {
      // If opening the form failed, restore only verified consent state.
      try {
        await readAndApplyConsent();
      } catch (consentError) {
        console.warn("Unable to restore ad consent state:", consentError);
      }
      throw error;
    }

    const updatedConsentInfo = await readAndApplyConsent();
    return { formShown: true, consentInfo: updatedConsentInfo };
  });
}
