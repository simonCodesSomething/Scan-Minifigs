import { useEffect, useRef } from "react";
import { useIosInterest } from "../hooks/useIosInterest";
import type { IosModalSource } from "../hooks/useIosInterestImpression";
import { trackEvent, type SeriesConversionContext } from "../services/analytics";
import { IosInterestCampaign } from "./IosInterestCampaign";

export function IosInterestPopup({ source, onContinue, continuesToScanner = true, seriesContext }: {
  source: IosModalSource;
  onContinue: () => void;
  continuesToScanner?: boolean;
  seriesContext?: SeriesConversionContext;
}) {
  const { answer } = useIosInterest();
  const dialog = useRef<HTMLDialogElement>(null);
  const closed = useRef(false);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  useEffect(() => {
    if (!answer) return;
    if (answer !== "popup") {
      dialog.current?.close();
      return;
    }

    const timer = window.setTimeout(() => dialog.current?.close(), 3000);
    return () => window.clearTimeout(timer);
  }, [answer]);

  return (
    <dialog
      ref={dialog}
      className="sm-ios-popup"
      aria-labelledby="ios-interest-title"
      onClose={() => {
        if (closed.current) return;
        closed.current = true;
        // Explicit responses are tracked at the button, before the dialog closes.
        if (!answer) trackEvent("iosInterestDismiss", { interest_placement: source, ...seriesContext });
        onContinue();
      }}
      onCancel={(event) => {
        if (!answer) event.preventDefault();
      }}
    >
      <IosInterestCampaign source="popup" modalSource={source} continuesToScanner={continuesToScanner} seriesContext={seriesContext} />
    </dialog>
  );
}
