import { useEffect, useRef } from "react";
import { useIosInterest } from "../hooks/useIosInterest";
import { IosInterestCampaign } from "./IosInterestCampaign";

export function IosInterestPopup({ onContinue }: { onContinue: () => void }) {
  const { answer } = useIosInterest();
  const dialog = useRef<HTMLDialogElement>(null);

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
      onClose={onContinue}
      onCancel={(event) => {
        if (!answer) event.preventDefault();
      }}
    >
      <IosInterestCampaign source="popup" />
    </dialog>
  );
}
