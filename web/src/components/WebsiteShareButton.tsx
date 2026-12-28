import { useRef, useState } from "react";
import { seriesUrl, SITE, siteUrl } from "../config/site";
import { trackEvent } from "../services/analytics";
import { colors as c } from "../styles/theme";

type Props =
  | { surface: "home" | "scanner" }
  | { surface: "series"; setNumber: string; seriesName?: string };

type Feedback = "idle" | "copied" | "native" | "copy_retry" | "manual";

export function WebsiteShareButton(props: Props) {
  const [feedback, setFeedback] = useState<Feedback>("idle");
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);

  const url = props.surface === "series"
    ? seriesUrl(props.setNumber)
    : siteUrl(props.surface === "scanner" ? SITE.paths.scan : SITE.paths.home);
  const title = props.surface === "series"
    ? `LEGO ${props.seriesName ?? "set"} (${props.setNumber}) | Scan-Minifigs`
    : props.surface === "scanner"
      ? "Scan-Minifigs Web Scanner"
      : SITE.name;
  const label = props.surface === "series"
    ? "Share this series"
    : props.surface === "scanner" ? "Share scanner" : "Share Scan-Minifigs";

  // Share the official public link, never a local/dev URL, query string,
  // collection state, or scan result. Report only a successful API action.
  function trackShare(method: "native" | "copy") {
    trackEvent("webShareAction", {
      share_method: method,
      share_surface: props.surface,
      page_path: new URL(url).pathname,
      set_number: props.surface === "series" ? props.setNumber : undefined,
    });
  }

  async function copyLink() {
    try {
      if (typeof navigator.clipboard?.writeText !== "function") {
        setFeedback("manual");
        return;
      }
      await navigator.clipboard.writeText(url);
      setFeedback("copied");
      trackShare("copy");
    } catch {
      // Browsers without clipboard permission can still select the clean URL.
      setFeedback("manual");
    }
  }

  async function share() {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);

    try {
      if (feedback === "copy_retry" || feedback === "manual") {
        await copyLink();
        return;
      }

      const data: ShareData = { title, url };
      if (
        typeof navigator.share === "function" &&
        (typeof navigator.canShare !== "function" || navigator.canShare(data))
      ) {
        try {
          // Call in the click handler before any await; user activation is required.
          await navigator.share(data);
          setFeedback("native");
          trackShare("native");
        } catch (error) {
          if (error instanceof Error && error.name === "AbortError") {
            // A canceled share isn't a conversion.
            setFeedback("idle");
          } else {
            // A fresh tap gives clipboard fallback its own user activation.
            setFeedback("copy_retry");
          }
        }
      } else {
        await copyLink();
      }
    } catch {
      setFeedback("copy_retry");
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }

  return (
    <div className="sm-share-control">
      <button
        type="button"
        onClick={() => void share()}
        disabled={pending}
        aria-label={feedback === "manual" || feedback === "copy_retry" ? "Copy link" : label}
        title={feedback === "manual" || feedback === "copy_retry" ? "Copy link" : label}
        className="sm-share-icon"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4" />
        </svg>
      </button>
      <div className={feedback === "idle" ? "sm-share-feedback sm-share-feedback-idle" : "sm-share-feedback"}>
      <div role="status" aria-live="polite" style={{ color: c.muted, fontSize: 13 }}>
        {feedback === "copied" && "Link copied!"}
        {feedback === "native" && "Share action completed."}
        {feedback === "copy_retry" && "Share unavailable. Tap the share icon again to copy the link."}
        {feedback === "manual" && "Select and copy the link below."}
      </div>
      {feedback === "manual" && (
        <input
          type="text"
          aria-label="Public share link"
          readOnly
          value={url}
          onFocus={(event) => event.currentTarget.select()}
          style={{
            width: "100%",
            maxWidth: 380,
            boxSizing: "border-box",
            padding: 8,
            background: c.background,
            border: `1px solid ${c.border}`,
            borderRadius: 8,
            color: c.text,
            font: "inherit",
          }}
        />
      )}
      </div>
    </div>
  );
}
