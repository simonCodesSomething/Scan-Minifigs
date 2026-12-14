
import {
    createContext,
    useContext,
    useEffect,
    useState,
    type PropsWithChildren,
} from "react";

import { ADS_CONFIG } from "../config/ads";

type GoogleConsentCallback = {
  CONSENT_API_READY?: () => void;
  CONSENT_DATA_READY?: () => void;
};

type GoogleConsentWindow = Window & {
  googlefc?: {
    callbackQueue?: GoogleConsentCallback[];
    showRevocationMessage?: () => void;
  };
};

type AdConsentContextValue = {
  consentReady: boolean;
  consentApiReady: boolean;
};

const AdConsentContext =
  createContext<AdConsentContextValue>({
    consentReady: false,
    consentApiReady: false,
  });

export function AdConsentProvider({
  children,
}: PropsWithChildren) {
  const [consentReady, setConsentReady] =
    useState(false);

  const [consentApiReady, setConsentApiReady] =
    useState(false);

  useEffect(() => {
    // Never initialize Google consent callbacks
    // during development or static rendering.
    if (
      __DEV__ ||
      !ADS_CONFIG.enabled ||
      typeof window === "undefined"
    ) {
      return;
    }

    let active = true;

    const googleWindow =
      window as GoogleConsentWindow;

    googleWindow.googlefc =
      googleWindow.googlefc || {};

    googleWindow.googlefc.callbackQueue =
      googleWindow.googlefc.callbackQueue || [];

    googleWindow.googlefc.callbackQueue.push({
      CONSENT_API_READY: () => {
        if (active) {
          setConsentApiReady(true);
        }
      },
    });

    googleWindow.googlefc.callbackQueue.push({
      CONSENT_DATA_READY: () => {
        if (active) {
          setConsentReady(true);
        }
      },
    });

    return () => {
      active = false;
    };
  }, []);

  return (
    <AdConsentContext.Provider
      value={{
        consentReady,
        consentApiReady,
      }}
    >
      {children}
    </AdConsentContext.Provider>
  );
}

export function useAdConsent() {
  return useContext(AdConsentContext);
}
