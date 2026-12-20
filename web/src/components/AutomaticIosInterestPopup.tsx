import { useIsFocused } from "expo-router";
import { useEffect, useState } from "react";
import { isIosPopupDevice, useIosInterest } from "../hooks/useIosInterest";
import { useAnalyticsConsent } from "./AnalyticsConsent.web";
import { IosInterestPopup } from "./IosInterestPopup";

const AUTO_POPUP_DELAY_MS = 5000;

type Props = {
  source: "homepage_modal" | "scanner_modal";
  enabled?: boolean;
};

export function AutomaticIosInterestPopup({ source, enabled = true }: Props) {
  const focused = useIsFocused();
  const { answer } = useIosInterest();
  const { consentReady, showConsentBanner } = useAnalyticsConsent();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!focused || !enabled) {
      setOpen(false);
      return;
    }

    // Let visitors finish the privacy choice first; declining analytics
    // does not prevent the campaign from being shown.
    if (open || answer !== null || !consentReady || showConsentBanner ||
        !isIosPopupDevice() || typeof HTMLDialogElement === "undefined" ||
        !HTMLDialogElement.prototype.showModal) return;

    let timer: number | undefined;

    function clearTimer() {
      if (timer !== undefined) window.clearTimeout(timer);
      timer = undefined;
    }

    function schedule() {
      clearTimer();
      if (document.hidden) return;
      timer = window.setTimeout(() => {
        timer = undefined;
        if (document.hidden) return;
        // The existing Web Scanner button can open the same dialog manually.
        if (document.querySelector("dialog[open]")) {
          schedule();
          return;
        }
        setOpen(true);
      }, AUTO_POPUP_DELAY_MS);
    }

    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => {
      clearTimer();
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [answer, consentReady, enabled, focused, open, showConsentBanner]);

  if (!open || !focused || !enabled) return null;

  return (
    <IosInterestPopup
      source={source}
      continuesToScanner={false}
      onContinue={() => setOpen(false)}
    />
  );
}
