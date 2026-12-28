import type { Metadata } from "expo-router/server";
import { useEffect, useRef, useState } from "react";
import { createScannerMetadata } from "../../config/seo";

import { useIsFocused } from "expo-router";
import { Footer, Header } from "../../components/CatalogUI";
import { IosInterestCampaign } from "../../components/IosInterestCampaign";
import { AutomaticIosInterestPopup } from "../../components/AutomaticIosInterestPopup";
import { IosInterestPopup } from "../../components/IosInterestPopup";
import { isIosPopupDevice, useIosInterest } from "../../hooks/useIosInterest";
import { useAnalyticsConsent } from "../../components/AnalyticsConsent.web";
import HuntPanel, {
  groupHuntSeries,
  huntButton,
  huntCard,
  HuntProgress,
  primaryButton,
} from "../../components/HuntPanel";
import { useHuntSession } from "../../hooks/useHuntSession";
import { useScanSound } from "../../hooks/useScanSound";
import { trackEvent, useAnalyticsReady } from "../../services/analytics";

import { BrowserDatamatrixCodeReader } from "@zxing/browser";

import { DecodeHintType } from "@zxing/library";

import {
  fetchScannerLookup,
  normalizeDataMatrixCode,
} from "../../services/catalog";

import type { ScannerLookup, ScannerMatch } from "../../services/catalog";

type ScannerControls = {
  stop: () => void;
};

type ScannerStatus = "idle" | "starting" | "scanning" | "error";

type CatalogStatus = "loading" | "ready" | "error";

function ScannerToggle({
  kind,
  enabled,
  onClick,
}: {
  kind: "sound" | "flashlight";
  enabled: boolean;
  onClick: () => void;
}) {
  const label = kind === "sound" ? "Scan sound" : "Flashlight";
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={enabled}
      title={`${label}: ${enabled ? "On" : "Off"}`}
      onClick={onClick}
      style={{
        ...huntButton,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        width: 44,
        height: 44,
        padding: 0,
        color: enabled ? "#7CC6FA" : "#AFC4DB",
        backgroundColor: enabled ? "#183A53" : "#0F2538",
        borderColor: enabled ? "#7CC6FA" : "#365069",
      }}
    >
      <svg
        width="23"
        height="23"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {kind === "sound" ? (
          <>
            <path d="M11 5 6 9H3v6h3l5 4z" />
            {enabled ? (
              <>
                <path d="M15 9a4.5 4.5 0 0 1 0 6" />
                <path d="M18 6a9 9 0 0 1 0 12" />
              </>
            ) : (
              <path d="m16 9 5 6m0-6-5 6" />
            )}
          </>
        ) : (
          <>
            <path d="m13 2-8 12h7l-1 8 8-12h-7l1-8Z" fill={enabled ? "currentColor" : "none"} />
            {!enabled && <path d="m3 3 18 18" strokeWidth="2.4" />}
          </>
        )}
      </svg>
    </button>
  );
}

function ScannerOverlay({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      role="region"
      aria-label="Scanner setup"
      style={{
        position: "relative",
        width: "100%",
        maxWidth: 480,
        minHeight: 400,
        margin: "0 auto",
        backgroundColor: "#061426",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
        boxSizing: "border-box",
        textAlign: "center",
        gap: 16,
      }}
    >
      {children}
    </div>
  );
}

export function generateMetadata(): Metadata {
  return createScannerMetadata();
}

export default function ScanScreen() {
  const isFocused = useIsFocused();
  const analyticsReady = useAnalyticsReady();
  const scannerOpenTrackedRef = useRef(false);
  const hunt = useHuntSession();
  const scanSound = useScanSound();
  const [showHunt, setShowHunt] = useState(false);
  const [selectedSeries, setSelectedSeries] = useState<string | null>(null);
  const [torchAvailable, setTorchAvailable] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [torchError, setTorchError] = useState("");

  const videoRef = useRef<HTMLVideoElement>(null);

  const controlsRef = useRef<ScannerControls | null>(null);

  const sessionRef = useRef(0);

  const lastResultRef = useRef("");

  const lookupRef = useRef<ScannerLookup | null>(null);

  const startingRef = useRef(false);

  const [status, setStatus] = useState<ScannerStatus>("idle");

  const [catalogStatus, setCatalogStatus] = useState<CatalogStatus>("loading");

  const [catalogAttempt, setCatalogAttempt] = useState(0);

  const [catalogError, setCatalogError] = useState("");

  const [cameraPending, setCameraPending] = useState(false);

  const [result, setResult] = useState("");

  const [scanResult, setScanResult] = useState<ScannerMatch | null>(null);

  const [error, setError] = useState("");

  const [cameraRequested, setCameraRequested] = useState(false);
  const { answer } = useIosInterest();
  const { consentReady, showConsentBanner } = useAnalyticsConsent();
  const [cameraInterestOpen, setCameraInterestOpen] = useState(false);

  // Track one open per focused visit. Wait for analytics readiness in
  // production, including when consent is granted after the page opens.
  useEffect(() => {
    if (!isFocused) {
      scannerOpenTrackedRef.current = false;
      return;
    }

    if (!scannerOpenTrackedRef.current && analyticsReady) {
      scannerOpenTrackedRef.current = true;
      trackEvent("webScannerOpen");
    }
  }, [isFocused, analyticsReady]);

  // Load the scanning catalog when the screen opens.

  useEffect(() => {
    if (!isFocused) {
      return;
    }

    let active = true;

    setCatalogStatus("loading");
    setCatalogError("");

    fetchScannerLookup()
      .then((lookup) => {
        if (!active) {
          return;
        }

        lookupRef.current = lookup;

        setCatalogStatus("ready");
      })
      .catch((err) => {
        if (!active) {
          return;
        }

        console.error("[Web Scanner] Catalog error:", err);

        lookupRef.current = null;

        setCatalogError(
          "Unable to load the minifigure catalog. Check your internet connection and try again.",
        );

        setCatalogStatus("error");
      });

    return () => {
      active = false;
    };
  }, [catalogAttempt, isFocused]);

  function releaseCamera() {
    controlsRef.current?.stop();
    controlsRef.current = null;

    const video = videoRef.current;

    if (video) {
      const stream = video.srcObject;

      if (stream instanceof MediaStream) {
        stream.getTracks().forEach((track) => {
          track.stop();
        });
      }

      video.srcObject = null;
    }
  }

  function stopCamera() {
    scanSound.stop();
    sessionRef.current += 1;

    releaseCamera();

    setStatus("idle");
    setTorchAvailable(false);
    setTorchOn(false);
    setTorchError("");
  }

  // Use the same parsing logic as Android and
  // resolve the code against the in-memory catalog.

  function identifyMinifigure(raw: string) {
    const code = normalizeDataMatrixCode(raw);

    if (!code) {
      return;
    }

    if (code === lastResultRef.current) {
      return;
    }

    lastResultRef.current = code;

    // Optional haptic confirmation only for newly accepted codes.
    // Unsupported browsers (including iOS Safari) continue normally.
    try {
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        navigator.vibrate(80);
      }
    } catch {
      // Haptics must never interrupt scanning.
    }

    const match = lookupRef.current?.get(code) ?? null;

    setResult(code);
    setScanResult(match);
    // The existing last-result guard prevents repeated continuous reads.
    // Only collect a normalized seven-digit candidate product code, never
    // the full Data Matrix payload or arbitrary scanned text. Prefix it
    // so Analytics preserves it as text (including any leading zeroes).
    if (match) {
      trackEvent("webScanSuccess");
    } else {
      trackEvent("webScanUnknown", {
        unknown_scan_code: /^\d{7}$/.test(code) ? `dm_${code}` : undefined,
      });
    }
    if (match) {
      scanSound.playSuccess();
      hunt.touch();
      setSelectedSeries(match.series.id);
    }

    if (__DEV__) {
      console.log("[Web Scanner] Data Matrix:", code);

      if (match) {
        console.log("[Web Scanner] Minifigure found:", {
          id: match.minifigure.id,
          name: match.minifigure.name,
          series: match.series.name,
        });
      } else {
        console.log("[Web Scanner] Unknown Data Matrix:", code);
      }
    }
  }

  async function startCamera() {
    if (
      !isFocused ||
      startingRef.current ||
      status === "starting" ||
      status === "scanning" ||
      catalogStatus !== "ready" ||
      !hunt.ready ||
      !lookupRef.current
    ) {
      return;
    }

    scanSound.prepare();
    setError("");

    lastResultRef.current = "";

    if (!navigator.mediaDevices?.getUserMedia) {
      trackEvent("webScannerError", { reason: "camera_unavailable" });
      setError(
        "Camera access is unavailable. Use HTTPS or localhost in a supported browser.",
      );

      setStatus("error");

      return;
    }

    const video = videoRef.current;

    if (!video) {
      return;
    }

    hunt.expire();
    const session = ++sessionRef.current;

    startingRef.current = true;

    setCameraPending(true);
    setStatus("starting");

    try {
      const hints = new Map<DecodeHintType, unknown>();

      hints.set(DecodeHintType.TRY_HARDER, true);

      const reader = new BrowserDatamatrixCodeReader(hints, {
        delayBetweenScanAttempts: 150,
        delayBetweenScanSuccess: 500,
      });

      const controls = await reader.decodeFromConstraints(
        {
          audio: false,

          video: {
            facingMode: {
              ideal: "environment",
            },

            width: {
              ideal: 1920,
            },

            height: {
              ideal: 1080,
            },
          },
        },

        video,

        (decoded, _error, scannerControls) => {
          if (session !== sessionRef.current) {
            scannerControls.stop();
            return;
          }

          if (!decoded) {
            return;
          }

          identifyMinifigure(decoded.getText());
        },
      );

      if (session !== sessionRef.current) {
        controls.stop();

        releaseCamera();

        return;
      }

      controlsRef.current = controls;
      const stream = video.srcObject;
      const track =
        stream instanceof MediaStream ? stream.getVideoTracks()[0] : undefined;
      const caps = track?.getCapabilities?.() as
        | (MediaTrackCapabilities & { torch?: boolean })
        | undefined;
      setTorchAvailable(caps?.torch === true);
      setTorchOn(false);
      setTorchError("");

      setStatus("scanning");
      trackEvent("webScannerStart");
    } catch (err) {
      if (session !== sessionRef.current) {
        releaseCamera();

        return;
      }

      releaseCamera();

      console.error("[Web Scanner] Camera error:", err);

      // Do not send raw browser error messages to analytics.
      trackEvent("webScannerError", { reason: "camera_start_failed" });

      setError(
        err instanceof Error ? err.message : "Unable to start the camera.",
      );

      setStatus("error");
    } finally {
      startingRef.current = false;

      setCameraPending(false);
    }
  }

  // Stop the camera when navigating away, even
  // if Expo Router keeps the screen mounted.

  useEffect(() => {
    if (!isFocused) {
      setCameraInterestOpen(false);
      stopCamera();
    }
  }, [isFocused]);

  // Release the camera when the browser tab
  // becomes hidden or the screen unmounts.

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        setCameraInterestOpen(false);
        stopCamera();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      sessionRef.current += 1;

      releaseCamera();

      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  const cameraActive = status === "scanning" || status === "starting";

  const cameraDisabled =
    !cameraActive &&
    (catalogStatus !== "ready" || !hunt.ready || cameraPending);

  function continueToCamera() {
    setCameraInterestOpen(false);
    if (!isFocused || document.hidden) return;

    setCameraRequested(true);
    setShowHunt(false);
    void startCamera();
  }

  function enableCamera() {
    if (cameraInterestOpen) return;
    scanSound.prepare();

    if (
      answer === null &&
      consentReady &&
      !showConsentBanner &&
      isIosPopupDevice() &&
      typeof HTMLDialogElement !== "undefined" &&
      typeof HTMLDialogElement.prototype.showModal === "function"
    ) {
      setCameraInterestOpen(true);
      return;
    }

    continueToCamera();
  }

  const showOverlay =
    isFocused &&
    (catalogStatus !== "ready" ||
      !hunt.ready ||
      (!cameraRequested && !showHunt));

  useEffect(() => {
    if (!isFocused) {
      return;
    }

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isFocused]);

  const scannerOverlay =
    catalogStatus === "loading" || !hunt.ready ? (
      <ScannerOverlay>
        <style>
          {`
            @keyframes scannerSpin {
              to {
                transform: rotate(360deg);
              }
            }
          `}
        </style>

        <div
          aria-hidden="true"
          style={{
            width: 52,
            height: 52,
            border: "4px solid #284864",
            borderTopColor: "#7CC6FA",
            borderRadius: "50%",
            animation: "scannerSpin 0.8s linear infinite",
          }}
        />

        <div
          role="status"
          style={{
            color: "#F1F5F9",
            fontSize: 20,
            fontWeight: 700,
          }}
        >
          Loading minifigures...
        </div>

        <div
          style={{
            color: "#AFC4DB",
            fontSize: 14,
          }}
        >
          Preparing your scanner
        </div>
      </ScannerOverlay>
    ) : catalogStatus === "error" ? (
      <ScannerOverlay>
        <div
          style={{
            color: "#FCA5A5",
            fontSize: 24,
            fontWeight: 700,
          }}
        >
          Catalog unavailable
        </div>

        <div
          role="alert"
          style={{
            color: "#AFC4DB",
            maxWidth: 340,
            lineHeight: 1.6,
          }}
        >
          {catalogError}
        </div>

        <button
          type="button"
          onClick={() => setCatalogAttempt((previous) => previous + 1)}
          style={{
            width: "100%",
            maxWidth: 320,
            minHeight: 52,
            border: "none",
            borderRadius: 12,
            backgroundColor: "#7CC6FA",
            color: "#061426",
            fontSize: 16,
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Try Again
        </button>
      </ScannerOverlay>
    ) : !cameraRequested ? (
      <ScannerOverlay>
        <svg
          width="64"
          height="64"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#7CC6FA"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z" />
          <circle cx="12" cy="13" r="4" />
        </svg>

        <div
          style={{
            color: "#F1F5F9",
            fontSize: 24,
            fontWeight: 700,
          }}
        >
          Camera Access Required
        </div>

        <div
          style={{
            color: "#AFC4DB",
            maxWidth: 340,
            lineHeight: 1.6,
          }}
        >
          Allow camera access to identify LEGO minifigures by scanning the Data
          Matrix code on the box.
        </div>

        <button
          type="button"
          onClick={enableCamera}
          style={{
            width: "100%",
            maxWidth: 320,
            minHeight: 52,
            border: "none",
            borderRadius: 12,
            backgroundColor: "#7CC6FA",
            color: "#061426",
            fontSize: 16,
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Enable Camera
        </button>
        {Object.keys(hunt.collected).length > 0 && (
          <button type="button" style={huntButton} onClick={openHunt}>
            View Collection
          </button>
        )}
        <div
          style={{
            color: "#AFC4DB",
            fontSize: 12,
            maxWidth: 300,
            lineHeight: 1.6,
          }}
        >
          Camera images are processed locally and are never uploaded.
        </div>
      </ScannerOverlay>
    ) : null;

  async function toggleTorch() {
    const stream = videoRef.current?.srcObject;
    const track =
      stream instanceof MediaStream ? stream.getVideoTracks()[0] : undefined;
    if (!track || !torchAvailable) return;
    try {
      await track.applyConstraints({
        advanced: [{ torch: !torchOn } as MediaTrackConstraintSet],
      });
      if (track.readyState === "live") setTorchOn(!torchOn);
      setTorchError("");
    } catch {
      setTorchError("Flashlight is unavailable on this camera.");
    }
  }

  // Track user-initiated collection actions from either view.
  // No figure identifiers, codes, or collection contents are sent.
  function toggleCollected(id: string) {
    const wasCollected = hunt.collected[id] === true;
    hunt.toggleCollected(id);
    trackEvent(wasCollected ? "webCollectionRemove" : "webCollectionAdd");
  }

  function openHunt() {
    trackEvent("webCollectionView");
    stopCamera();
    hunt.expire();
    setShowHunt(true);
  }

  function returnToScanner() {
    hunt.expire();
    setShowHunt(false);
    setCameraRequested(true);
    // The video remains mounted, allowing the user gesture to start the camera.
    void startCamera();
  }

  function endHunt() {
    stopCamera();
    hunt.endHunt();
    trackEvent("webCollectionClear");
    setShowHunt(false);
    setResult("");
    setScanResult(null);
    setSelectedSeries(null);
    lastResultRef.current = "";
    setCameraRequested(false);
  }

  const groups = groupHuntSeries(lookupRef.current);
  const selected = groups.find(
    (g) => g.series.id === (scanResult?.series.id ?? selectedSeries),
  );
  const unique = selected
    ? [...selected.figures.keys()].filter((id) => hunt.collected[id] === true)
      .length
    : 0;
  const total = selected
    ? Math.max(selected.figures.size, selected.series.total_figures ?? 0)
    : 0;
  const collected = scanResult
    ? hunt.collected[scanResult.minifigure.id] === true
    : false;
  const totalCollected = Object.keys(hunt.collected).length;
  const frameColor =
    !cameraActive || !result ? "#7CC6FA" : scanResult ? "#86EFAC" : "#FBBF24";

  const seriesAccentColor = scanResult?.series.accent_color?.trim();

  const resultBorderColor =
    seriesAccentColor && /^#[0-9a-fA-F]{6}$/.test(seriesAccentColor)
      ? seriesAccentColor
      : "#38BDF8";
  return (
    <div
      style={{
        display: isFocused ? "flex" : "none",
        flexDirection: "column",
        position: "fixed",
        inset: 0,
        zIndex: 9000,
        overflowY: "auto",
        background: "#061426",
        color: "#F1F5F9",
        fontFamily: "system-ui, sans-serif",
        paddingTop: "env(safe-area-inset-top)",
        paddingBottom: "env(safe-area-inset-bottom)",
        boxSizing: "border-box",
      }}
    >
      <Header showShare={!cameraActive && !cameraPending && !cameraInterestOpen && !showHunt} />
      <div
        style={{
          flex: "1 0 auto",
          minWidth: 0,
          width: "100%",
          padding: "18px 12px 24px",
          boxSizing: "border-box",
        }}
      >
        <header
          style={{
            width: "100%",
            maxWidth: showHunt ? 480 : 380,
            margin: "0 auto 12px",
            boxSizing: "border-box",
          }}
        >
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>
            LEGO Minifigure & Mighty Machines Scanner
          </h1>
          <div style={{ color: "#AFC4DB", fontSize: 12 }}>
            Temporary collection · Beta
          </div>
        </header>
        {showOverlay && scannerOverlay}
        <style>{`
          .sm-scanner-main {
            width: 100%;
            max-width: 380px;
            margin: 0 auto;
            display: grid;
            gap: 12px;
            box-sizing: border-box;
          }
          .sm-scanner-layout {
            grid-template-columns: minmax(0, 1fr);
            gap: 12px;
            align-items: start;
          }
          .sm-camera-window {
            aspect-ratio: 1 / 1;
            width: 100%;
            max-width: 380px;
            margin-inline: auto;
            box-sizing: border-box;
          }
          .sm-scan-frame { width: 66%; }
        `}</style>
        <main
          className="sm-scanner-main"
          style={{
            ...(showHunt ? { maxWidth: 480 } : {}),
            // Keep the video mounted for the camera permission gesture.
            ...(showOverlay ? { display: "none" } : {}),
          }}
          inert={showOverlay}
        >
          <div
            className="sm-scanner-layout"
            style={{ display: showHunt ? "none" : "grid" }}
          >
            <div style={{ display: "grid", gap: 10, minWidth: 0 }}>
              <div
                className="sm-camera-window"
                style={{
                  position: "relative",
                  width: "100%",
                  background: "#000",
                  borderRadius: 12,
                  overflow: "hidden",
                }}
              >
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    objectPosition: "center",
                    display: "block",
                  }}
                />
                {cameraActive ? (
                  <>
                    <div
                      className="sm-scan-frame"
                      aria-hidden="true"
                      style={{
                        position: "absolute",
                        aspectRatio: "1",
                        top: "50%",
                        left: "50%",
                        transform: "translate(-50%, -50%)",
                        boxShadow: "0 0 0 100vmax rgba(0,0,0,.34)",
                        pointerEvents: "none",
                        borderRadius: 8,
                      }}
                    >
                      {[0, 1, 2, 3].map((i) => (
                        <span
                          key={i}
                          style={{
                            position: "absolute",
                            width: 24,
                            height: 24,
                            top: i < 2 ? 0 : undefined,
                            bottom: i >= 2 ? 0 : undefined,
                            left: i % 2 === 0 ? 0 : undefined,
                            right: i % 2 ? 0 : undefined,
                            borderTop:
                              i < 2 ? `3px solid ${frameColor}` : undefined,
                            borderBottom:
                              i >= 2 ? `3px solid ${frameColor}` : undefined,
                            borderLeft:
                              i % 2 === 0 ? `3px solid ${frameColor}` : undefined,
                            borderRight:
                              i % 2 ? `3px solid ${frameColor}` : undefined,
                            borderRadius: 5,
                          }}
                        />
                      ))}
                    </div>
                    <div
                      style={{
                        position: "absolute",
                        top: 8,
                        left: "50%",
                        transform: "translateX(-50%)",
                        background: "#061426dd",
                        borderRadius: 20,
                        padding: "5px 10px",
                        fontSize: 12,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {status === "starting"
                        ? "Starting camera…"
                        : "● Camera active"}
                    </div>
                  </>
                ) : (
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      display: "grid",
                      placeItems: "center",
                      color: "#AFC4DB",
                    }}
                  >
                    Camera paused
                  </div>
                )}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span
                  role="status"
                  style={{ flex: 1, minWidth: 90, fontSize: 12, color: "#AFC4DB" }}
                >
                  {status === "scanning"
                    ? "Continuous scanning"
                    : cameraPending
                      ? "Waiting for camera…"
                      : "Ready to scan"}
                </span>
                {status === "scanning" && (
                  <ScannerToggle kind="sound" enabled={scanSound.enabled} onClick={scanSound.toggle} />
                )}
                {torchAvailable && status === "scanning" && (
                  <ScannerToggle kind="flashlight" enabled={torchOn} onClick={() => void toggleTorch()} />
                )}
                <button
                  type="button"
                  style={cameraActive ? huntButton : primaryButton}
                  disabled={cameraDisabled}
                  onClick={cameraActive ? stopCamera : startCamera}
                >
                  {status === "starting"
                    ? "Cancel"
                    : status === "scanning"
                      ? "Pause"
                      : "Resume"}
                </button>
              </div>
              {torchError && (
                <div role="alert" style={{ color: "#FCA5A5", fontSize: 12 }}>
                  {torchError}
                </div>
              )}
              {error && (
                <div role="alert" style={{ ...huntCard, color: "#FCA5A5" }}>
                  {error}
                  <p style={{ marginBottom: 0 }}>
                    Check camera permissions in your browser settings, then try
                    Resume.
                  </p>
                </div>
              )}
            </div>
            <div style={{ display: "grid", gap: 10, minWidth: 0 }}>
              {scanResult ? (
                <section
                  style={{
                    ...huntCard,
                    borderColor: resultBorderColor,
                    display: "grid",
                    gap: 10,
                  }}
                >
                  <div
                    style={{ fontSize: 12, color: "#86EFAC", fontWeight: 700 }}
                  >
                    ✓ MINIFIGURE IDENTIFIED
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <div
                      style={{
                        width: 100,
                        height: 100,
                        flexShrink: 0,
                        backgroundColor: "#FFFFFF",
                        borderRadius: 8,
                        padding: 6,
                        boxSizing: "border-box",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        overflow: "hidden",
                      }}
                    >
                      {scanResult.minifigure.image ? (
                        <img
                          src={scanResult.minifigure.image}
                          alt={scanResult.minifigure.name ?? "Minifigure"}
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "contain",
                            display: "block",
                          }}
                        />
                      ) : (
                        <span
                          style={{
                            color: "#526C84",
                            fontSize: 11,
                            textAlign: "center",
                          }}
                        >
                          No image
                        </span>
                      )}
                    </div>
                    <div
                      style={{
                        flex: 1,
                        minWidth: 0,
                        display: "flex",
                        flexDirection: "column",
                        textAlign: "center",
                        gap: 6,
                      }}
                    >
                      <div
                        style={{
                          fontSize: 21,
                          fontWeight: 700,
                          overflowWrap: "anywhere",
                          lineHeight: 1.2,
                          width: "100%",
                          textAlign: "center",
                        }}
                      >
                        {scanResult.minifigure.name ?? "LEGO Minifigure"}
                      </div>
                      <div
                        style={{
                          color: "#7CC6FA",
                          fontSize: 14,
                          width: "100%",
                          textAlign: "center",
                        }}
                      >
                        {scanResult.series.name} · {scanResult.series.Set}
                      </div>
                      <button
                        type="button"
                        aria-pressed={collected}
                        aria-label={
                          collected ? "Remove from collection" : "Add to Collection"
                        }
                        style={{
                          ...(collected ? huntButton : primaryButton),
                          width: "100%",
                          boxSizing: "border-box",
                          ...(collected
                            ? {
                              background: "#123B30",
                              color: "#86EFAC",
                              borderColor: "#86EFAC",
                            }
                            : {}),
                        }}
                        onClick={() =>
                          toggleCollected(scanResult.minifigure.id)
                        }
                      >
                        {collected ? "✓ Added" : "+ Add to Collection"}
                      </button>
                    </div>
                  </div>
                </section>
              ) : result ? (
                <section
                  role="status"
                  style={{ ...huntCard, borderColor: "#FBBF24" }}
                >
                  <strong style={{ color: "#FBBF24" }}>Unknown collectible</strong>
                  <p style={{ margin: "8px 0", fontSize: 14 }}>
                    No unique match in the current catalog. Try another box.
                  </p>
                  <span
                    style={{
                      color: "#AFC4DB",
                      fontSize: 12,
                      overflowWrap: "anywhere",
                    }}
                  >
                    Code: {result}
                  </span>
                </section>
              ) : (
                <section style={{ ...huntCard, display: "grid", gap: 10 }}>
                  <strong style={{ fontSize: 18 }}>Where to scan</strong>
                  {/* Replace this placeholder with the actual packaging photo when available. */}
                  <div
                    style={{
                      width: "100%",
                      aspectRatio: "4 / 3",
                      boxSizing: "border-box",
                      borderRadius: 10,
                      overflow: "hidden",
                      background: "#18354E",
                    }}
                  >
                    <img
                      src="/images/scan-guide.webp"
                      alt="Location of the Data Matrix code on LEGO minifigure packaging"
                      width={1200}
                      height={900}
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "contain",
                        display: "block",
                      }}
                    />
                  </div>
                  <p
                    style={{
                      margin: 0,
                      color: "#F1F5F9",
                      fontSize: 14,
                      lineHeight: 1.5,
                    }}
                  >
                    Aim your camera at the small square Data Matrix code on the
                    bottom of the box.
                  </p>
                  <p
                    style={{
                      margin: 0,
                      color: "#AFC4DB",
                      fontSize: 13,
                      lineHeight: 1.5,
                    }}
                  >
                    Minifigures are identified automatically.
                  </p>
                </section>
              )}
              {(selected || totalCollected > 0) && (
                <button
                  type="button"
                  style={{
                    ...huntCard,
                    textAlign: "left",
                    cursor: "pointer",
                    font: "inherit",
                  }}
                  onClick={openHunt}
                >
                  {selected ? (
                    <HuntProgress
                      name={`${selected.series.name} collection progress`}
                      unique={unique}
                      total={total}
                    />
                  ) : (
                    <strong>{totalCollected} minifigures in your collection</strong>
                  )}
                  <div
                    style={{
                      textAlign: "right",
                      color: "#7CC6FA",
                      fontSize: 14,
                      marginTop: 5,
                    }}
                  >
                    View Collection ›
                  </div>
                </button>
              )}
              <div
                style={{
                  textAlign: "center",
                  color: "#AFC4DB",
                  fontSize: 11,
                  lineHeight: 1.5,
                }}
              >
                {hunt.storageAvailable
                  ? "Your collection expires after 24 hours of inactivity."
                  : "Browser storage unavailable. Collection data may be lost on refresh."}
                <br />
                Camera images are processed locally and are not uploaded.
              </div>
            </div>
          </div>
          {showHunt && (
            <HuntPanel
              lookup={lookupRef.current}
              collected={hunt.collected}
              seriesId={selectedSeries}
              onChange={toggleCollected}
              onBack={returnToScanner}
              onEnd={endHunt}
              storageAvailable={hunt.storageAvailable}
            />
          )}
        </main>
        <IosInterestCampaign source="scanner" hidden={showHunt} />
        <AutomaticIosInterestPopup
          source="scanner_modal"
          enabled={
            !cameraInterestOpen &&
            !cameraRequested &&
            !cameraActive &&
            !cameraPending &&
            !showHunt &&
            catalogStatus === "ready" &&
            hunt.ready
          }
        />
        {cameraInterestOpen && isFocused && (
          <IosInterestPopup
            source="scanner_camera_modal"
            continuesToScanner={false}
            onContinue={continueToCamera}
          />
        )}
      </div>
      <Footer />
    </div>
  );
}
