
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
    type PropsWithChildren,
} from "react";

import {
    setAnalyticsConsent,
} from "../services/analytics";

export type AnalyticsConsentPreference =
  | "unknown"
  | "granted"
  | "denied";

const STORAGE_KEY =
  "scan-minifigs.analytics-consent.v1";

type AnalyticsConsentContextValue = {
  preference: AnalyticsConsentPreference;
  consentReady: boolean;
  analyticsAllowed: boolean;
  showConsentBanner: boolean;
  preferencesOpen: boolean;
  acceptAnalytics: () => void;
  declineAnalytics: () => void;
  openPreferences: () => void;
  closePreferences: () => void;
};

const AnalyticsConsentContext =
  createContext<AnalyticsConsentContextValue>({
    preference: "unknown",
    consentReady: false,
    analyticsAllowed: false,
    showConsentBanner: false,
    preferencesOpen: false,
    acceptAnalytics: () => {},
    declineAnalytics: () => {},
    openPreferences: () => {},
    closePreferences: () => {},
  });

function normalizePreference(
  value: string | null,
): AnalyticsConsentPreference {
  if (value === "granted") {
    return "granted";
  }

  if (value === "denied") {
    return "denied";
  }

  return "unknown";
}

function readPreference(): AnalyticsConsentPreference {
  if (typeof window === "undefined") {
    return "unknown";
  }

  try {
    return normalizePreference(
      window.localStorage.getItem(STORAGE_KEY),
    );
  } catch {
    return "unknown";
  }
}

function persistPreference(
  preference: AnalyticsConsentPreference,
): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      preference,
    );
  } catch {
    // Continue with session-only consent if
    // browser storage is unavailable.
  }
}

export function AnalyticsConsentProvider({
  children,
}: PropsWithChildren) {
  const [preference, setPreference] =
    useState<AnalyticsConsentPreference>(
      "unknown",
    );

  const [consentReady, setConsentReady] =
    useState(false);

  const [preferencesOpen, setPreferencesOpen] =
    useState(false);

  // Restore the saved preference after hydration.
  useEffect(() => {
    const savedPreference = readPreference();

    setAnalyticsConsent(
      savedPreference === "granted",
    );

    setPreference(savedPreference);
    setConsentReady(true);

    // Synchronize consent across browser tabs.
    const handleStorageChange = (
      event: StorageEvent,
    ) => {
      if (
        event.key !== STORAGE_KEY &&
        event.key !== null
      ) {
        return;
      }

      const updatedPreference = readPreference();

      setAnalyticsConsent(
        updatedPreference === "granted",
      );

      setPreference(updatedPreference);
    };

    window.addEventListener(
      "storage",
      handleStorageChange,
    );

    return () => {
      window.removeEventListener(
        "storage",
        handleStorageChange,
      );

      setAnalyticsConsent(false);
    };
  }, []);

  const updatePreference = useCallback(
    (
      nextPreference: AnalyticsConsentPreference,
    ) => {
      // Update the tracking service immediately.
      setAnalyticsConsent(
        nextPreference === "granted",
      );

      persistPreference(nextPreference);

      setPreference(nextPreference);
      setPreferencesOpen(false);
    },
    [],
  );

  const acceptAnalytics = useCallback(() => {
    updatePreference("granted");
  }, [updatePreference]);

  const declineAnalytics = useCallback(() => {
    updatePreference("denied");
  }, [updatePreference]);

  const openPreferences = useCallback(() => {
    setPreferencesOpen(true);
  }, []);

  const closePreferences = useCallback(() => {
    setPreferencesOpen(false);
  }, []);

  const analyticsAllowed =
    consentReady &&
    preference === "granted";

  const showConsentBanner =
    consentReady &&
    (
      preference === "unknown" ||
      preferencesOpen
    );

  return (
    <AnalyticsConsentContext.Provider
      value={{
        preference,
        consentReady,
        analyticsAllowed,
        showConsentBanner,
        preferencesOpen,
        acceptAnalytics,
        declineAnalytics,
        openPreferences,
        closePreferences,
      }}
    >
      {children}
    </AnalyticsConsentContext.Provider>
  );
}

export function useAnalyticsConsent() {
  return useContext(
    AnalyticsConsentContext,
  );
}
