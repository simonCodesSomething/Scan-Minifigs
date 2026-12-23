import { Ionicons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";
import { useIsFocused } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Linking,
  Modal,
  ScrollView,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { Minifigure } from "@/models/minifigure";
import { trackEvent } from "@/services/analytics";
import { recordSuccessfulScanForReview } from "@/services/appReview";
import { getSeries } from "@/services/series";
import { useCollectionStore } from "@/store/collectionStore";
import { useMinifigureStore } from "@/store/minifigureStore";
import { colors } from "@/styles/colors";
import { styles } from "@/styles/screens/scan.styles";
import CameraSettingsSheet from "../components/cameraSettingsSheet";

const CAMERA_START_TIMEOUT_MS = 15000;

type SeriesMetadata = {
  id: string;
  name: string;
  Set?: string | null;
  total_figures?: number | null;
  accent_color?: string | null;
};

function FigureImage({ figure, small = false }: { figure: Minifigure; small?: boolean }) {
  const uri = typeof figure.image === "string" ? figure.image : null;
  return (
    <View style={small ? styles.setFigureImageBox : styles.identificationImageBox}>
      {uri ? (
        <Image source={{ uri }} style={styles.containedFigureImage} resizeMode="contain" />
      ) : (
        <Ionicons name="image-outline" size={small ? 22 : 32} color={colors.textSecondary} />
      )}
    </View>
  );
}

export default function ScanScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const isFocused = useIsFocused();
  const insets = useSafeAreaInsets();
  // Android edge-to-edge layouts may report a zero safe-area inset briefly.
  // Keep floating controls below whichever status-bar height is larger.
  const controlsTop = Math.max(insets.top, StatusBar.currentHeight ?? 0) + 12;

  const addScan = useCollectionStore((state) => state.addScan);
  const collection = useCollectionStore((state) => state.collection);
  const addScanToHistory = useCollectionStore((state) => state.addScanToHistory);
  const increment = useCollectionStore((state) => state.increment);
  const decrement = useCollectionStore((state) => state.decrement);

  const lookupDataMatrix = useMinifigureStore((state) => state.lookupDataMatrix);
  const catalogFigures = useMinifigureStore((state) => state.minifigures);
  const catalogLoaded = useMinifigureStore((state) => state.loaded);
  const catalogLoading = useMinifigureStore((state) => state.loading);
  const catalogError = useMinifigureStore((state) => state.error);
  const loadMinifigures = useMinifigureStore((state) => state.loadMinifigures);

  const [showSettings, setShowSettings] = useState(false);
  const [continuousScan, setContinuousScan] = useState(true);
  const [hapticsEnabled, setHapticsEnabled] = useState(true);
  const [flashEnabled, setFlashEnabled] = useState(false);
  const [scannedCode, setScannedCode] = useState("");
  const [scanResult, setScanResult] = useState<Minifigure | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState(false);
  const [cameraAttempt, setCameraAttempt] = useState(0);
  const [permissionError, setPermissionError] = useState(false);
  const [permissionTimedOut, setPermissionTimedOut] = useState(false);
  const [seriesMetadata, setSeriesMetadata] = useState<SeriesMetadata[]>([]);
  const [frameSize, setFrameSize] = useState(0);
  const [setDrawerOpen, setSetDrawerOpen] = useState(false);
  const setDrawerOpenRef = useRef(false);
  const resultScroll = useRef<ScrollView>(null);

  // Series labels and expected totals are best-effort metadata. The actual
  // checklist uses the cached app catalog and requires no per-scan requests.
  useEffect(() => {
    if (!isFocused) return;
    let active = true;
    void getSeries().then((data) => {
      if (active && Array.isArray(data)) setSeriesMetadata(data);
    }).catch((error) => {
      console.warn("[Scanner] Series details unavailable:", error);
    });
    return () => { active = false; };
  }, [isFocused]);

  useEffect(() => {
    resultScroll.current?.scrollTo({ y: 0, animated: false });
  }, [scannedCode]);

  // Prevent duplicate scan callbacks and analytics events.
  const lastScannedCode = useRef("");

  // Track one scanner-open event per screen visit.
  const scannerVisitTracked = useRef(false);

  useEffect(() => {
    if (!isFocused) {
      scannerVisitTracked.current = false;
      return;
    }

    if (scannerVisitTracked.current) return;

    scannerVisitTracked.current = true;

    void trackEvent("scanner_opened");
  }, [isFocused]);

  const canStartCamera =
    isFocused && catalogLoaded && permission?.granted === true;

  useEffect(() => {
    if (permission || !isFocused) {
      setPermissionTimedOut(false);
      return;
    }

    const timeout = setTimeout(
      () => setPermissionTimedOut(true),
      CAMERA_START_TIMEOUT_MS,
    );

    return () => clearTimeout(timeout);
  }, [permission, isFocused]);

  useEffect(() => {
    if (!canStartCamera) {
      setCameraReady(false);
      setCameraError(false);
      return;
    }

    if (cameraReady || cameraError) return;

    const timeout = setTimeout(
      () => setCameraError(true),
      CAMERA_START_TIMEOUT_MS,
    );

    return () => clearTimeout(timeout);
  }, [canStartCamera, cameraReady, cameraError, cameraAttempt]);

  const retryCamera = () => {
    setCameraReady(false);
    setCameraError(false);
    setCameraAttempt((previous) => previous + 1);
  };

  const handlePermission = async () => {
    setPermissionError(false);

    try {
      if (permission && !permission.canAskAgain && !permission.granted) {
        await Linking.openSettings();
      } else {
        await requestPermission();
      }
    } catch (error) {
      console.warn("Failed to request camera permission:", error);
      setPermissionError(true);
    }
  };

  const quantities = useMemo(() => new Map(
    collection.map((item) => [item.id, item.quantity]),
  ), [collection]);
  const quantity = scanResult ? quantities.get(scanResult.id) ?? 0 : 0;
  const alreadyOwned = quantity > 0;

  const selectedSeriesId = scanResult?.seriesId;
  const series = seriesMetadata.find((item) => item.id === selectedSeriesId);
  const setFigures = useMemo(() => {
    if (!selectedSeriesId) return [];
    const unique = new Map<string, Minifigure>();
    for (const figure of catalogFigures) {
      if (figure.seriesId === selectedSeriesId) unique.set(figure.id, figure);
    }
    return [...unique.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [catalogFigures, selectedSeriesId]);
  const ownedUnique = setFigures.filter((figure) =>
    (quantities.get(figure.id) ?? 0) > 0,
  ).length;
  const expectedTotal = Number(series?.total_figures ?? 0);
  const seriesTotal = Math.max(
    setFigures.length,
    Number.isFinite(expectedTotal) && expectedTotal > 0 ? expectedTotal : 0,
  );
  const remaining = Math.max(0, seriesTotal - ownedUnique);
  const completion = seriesTotal ? (ownedUnique / seriesTotal) * 100 : 0;
  const completionWidth = `${completion}%` as const;
  const setNumber = scanResult?.set ?? series?.Set;
  const seriesLabel = series?.name || (setNumber ? `Set ${setNumber}` : "Series");
  const accent = typeof series?.accent_color === "string" &&
    /^#[0-9a-f]{6}$/i.test(series.accent_color)
    ? series.accent_color
    : colors.primary;

  const onBarcodeScanned = ({ data }: { data: string }) => {
    if (
      setDrawerOpenRef.current ||
      !isFocused ||
      !cameraReady ||
      cameraError ||
      !useMinifigureStore.getState().loaded
    ) {
      return;
    }

    const code = data.trim().split(/\s+/)[0];

    console.log("DATA MATRIX:", code);

    if (code === lastScannedCode.current) return;

    lastScannedCode.current = code;
    setScannedCode(code);

    const result = lookupDataMatrix(code);

    if (result) {
      console.log("MINIFIGURE FOUND:", result.id);

      setScanResult(result);
      addScanToHistory(result.id);

      // Record a successful minifigure identification.
      void trackEvent("scan_success", {
        series_id: result.seriesId,
        minifigure_id: result.id,
      });

      if (hapticsEnabled) {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        ).catch(() => { });
      }
    } else {
      console.log("UNKNOWN DATA MATRIX:", code);

      setScanResult(null);

      // Only track codes matching the expected seven-digit format.
      // Never send arbitrary barcode contents to Analytics.
      if (/^\d{7}$/.test(code)) {
        void trackEvent("scan_unknown", {
          unknown_scan_code: `dm_${code}`,
        });
      }

      if (hapticsEnabled) {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Error,
        ).catch(() => { });
      }
    }
  };

  const openSetDrawer = () => {
    if (!scanResult) return;
    setDrawerOpenRef.current = true;
    setSetDrawerOpen(true);
  };

  const closeSetDrawer = () => {
    setDrawerOpenRef.current = false;
    setSetDrawerOpen(false);
  };

  useEffect(() => {
    if (!isFocused) {
      setDrawerOpenRef.current = false;
      setSetDrawerOpen(false);
    }
  }, [isFocused]);

  const toggleFlash = () =>
    setFlashEnabled((previous) => !previous);

  const handleAddMinifigure = () => {
    if (!scanResult) return;

    if (alreadyOwned) {
      increment(scanResult.id);
    } else {
      addScan(scanResult.id);

      if (hapticsEnabled) {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        ).catch(() => { });
      }
    }

    void recordSuccessfulScanForReview();
  };

  // A failed catalog download is not an unknown barcode. Keep scanning
  // unavailable until the catalog is ready, while permitting cached data.
  if (!catalogLoaded) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.permissionContainer}>
          {catalogLoading ? (
            <>
              <ActivityIndicator size="large" color="#FBBF24" />
              <Text style={[styles.permissionText, { marginTop: 16 }]}>
                Loading minifigures...
              </Text>
            </>
          ) : (
            <>
              <Ionicons
                name="cloud-offline-outline"
                size={48}
                color="#FBBF24"
              />
              <Text style={[styles.permissionTitle, { marginTop: 16 }]}>
                Unable to load catalog
              </Text>
              <Text style={styles.permissionText}>
                {catalogError
                  ? "Please check your internet connection and try again."
                  : "Load the minifigure catalog before scanning."}
              </Text>
              <TouchableOpacity
                style={styles.permissionButton}
                onPress={() => void loadMinifigures()}
                accessibilityRole="button"
              >
                <Text style={styles.permissionButtonText}>
                  Try Again
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </SafeAreaView>
    );
  }

  if (!permission && !permissionTimedOut && !permissionError) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.permissionContainer}>
          <ActivityIndicator size="large" color="#FBBF24" />
          <Text style={[styles.permissionText, { marginTop: 16 }]}>
            Checking camera permission...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!permission?.granted) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.permissionContainer}>
          <Text style={styles.permissionTitle}>
            Camera Permission Required
          </Text>
          <Text style={styles.permissionText}>
            {permissionError || permissionTimedOut
              ? "Unable to check camera permission. Please try again."
              : "We need camera access to scan LEGO Minifigure codes."}
          </Text>
          <TouchableOpacity
            style={styles.permissionButton}
            onPress={() => void handlePermission()}
            accessibilityRole="button"
          >
            <Text style={styles.permissionButtonText}>
              {permission && !permission.canAskAgain
                ? "Open Settings"
                : permissionError || permissionTimedOut
                  ? "Try Again"
                  : "Grant Permission"}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (cameraError) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.permissionContainer}>
          <Ionicons
            name="camera-outline"
            size={48}
            color="#FBBF24"
          />
          <Text style={[styles.permissionTitle, { marginTop: 16 }]}>
            Unable to open camera
          </Text>
          <Text style={styles.permissionText}>
            Check that the camera is available and try again.
          </Text>
          <TouchableOpacity
            style={styles.permissionButton}
            onPress={retryCamera}
            accessibilityRole="button"
          >
            <Text style={styles.permissionButtonText}>
              Try Again
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.scannerContainer} edges={["left", "right"]}>
      <View
        style={styles.cameraRegion}
        onLayout={({ nativeEvent }) => {
          const { width, height } = nativeEvent.layout;
          // Reserve the lower viewport for floating result cards while keeping
          // the camera preview itself full-screen.
          const size = Math.floor(Math.min(width * 0.66, height * 0.30, 260));
          setFrameSize((previous) => previous === size ? previous : size);
        }}
      >
        {isFocused && (
          <CameraView
            key={cameraAttempt}
            style={styles.camera}
            facing="back"
            enableTorch={flashEnabled}
            barcodeScannerSettings={{ barcodeTypes: ["datamatrix"] }}
            onCameraReady={() => {
              console.log("CAMERA READY");
              setCameraReady(true);
            }}
            onMountError={(error) => {
              console.error("CAMERA MOUNT ERROR:", error);
              setCameraError(true);
            }}
            onBarcodeScanned={cameraReady && !setDrawerOpen ? onBarcodeScanned : undefined}
          />
        )}

        {!cameraReady && isFocused ? (
          <View style={styles.overlay} pointerEvents="none">
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.cameraStatusText}>Starting camera...</Text>
          </View>
        ) : frameSize > 0 && (
          <View
            style={[
              styles.scanFrame,
              { top: "36%", width: frameSize, height: frameSize, marginLeft: -frameSize / 2, marginTop: -frameSize / 2 },
            ]}
            pointerEvents="none"
          >
            {[styles.cornerTopLeft, styles.cornerTopRight, styles.cornerBottomLeft, styles.cornerBottomRight].map(
              (corner, index) => (
                <View key={index} style={[corner, {
                  width: 30, height: 30,
                  borderColor: scanResult ? colors.success : colors.primary,
                }]} />
              ),
            )}
          </View>
        )}
        <View style={[styles.scannerToolbar, { top: controlsTop }]}>
          <View style={styles.cameraStatus}>
            <View style={[styles.cameraStatusDot, {
              backgroundColor: cameraReady ? colors.success : colors.textSecondaryOnDark,
            }]} />
            <Text style={styles.cameraStatusText}>
              {cameraReady ? "Ready to scan" : "Starting camera..."}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.toolbarButton, flashEnabled && styles.toolbarButtonActive]}
            onPress={toggleFlash}
            accessibilityRole="button"
            accessibilityLabel={flashEnabled ? "Turn flashlight off" : "Turn flashlight on"}
            accessibilityState={{ selected: flashEnabled }}
          >
            <Ionicons name={flashEnabled ? "flash" : "flash-off"} size={23}
              color={flashEnabled ? colors.primary : colors.textOnDark} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.toolbarButton}
            onPress={() => setShowSettings(true)}
            accessibilityRole="button"
            accessibilityLabel="Scanner settings"
          >
            <Ionicons name="settings-outline" size={23} color={colors.textOnDark} />
          </TouchableOpacity>
        </View>

        <View style={styles.floatingResultStack} pointerEvents="box-none">
          <ScrollView
            ref={resultScroll}
            style={styles.resultScroll}
            contentContainerStyle={styles.resultContent}
            showsVerticalScrollIndicator={false}
          >
            {cameraReady && scanResult ? (
              <>
                <View style={[styles.identificationCard, { borderColor: accent }]}>
                  <View style={styles.identifiedDetails}>
                    <FigureImage figure={scanResult} />
                    <View style={styles.identifiedInfo}>
                      <View style={styles.identifiedRow}>
                        <Ionicons name="checkmark-circle" size={15} color={colors.success} />
                        <Text style={styles.identifiedLabel}>COLLECTIBLE IDENTIFIED</Text>
                      </View>
                      <Text style={styles.identifiedName}>{scanResult.name}</Text>
                      <Text style={styles.identifiedSeries}>
                        {seriesLabel}{series?.name && setNumber ? ` · ${setNumber}` : ""}
                      </Text>
                      {alreadyOwned ? (
                        <>
                          <Text style={styles.ownedStatus}>✓ In your collection</Text>
                          <View style={styles.resultQuantityRow}>
                            <TouchableOpacity
                              style={styles.resultQuantityButton}
                              onPress={() => decrement(scanResult.id)}
                              accessibilityRole="button" accessibilityLabel="Remove one copy"
                            >
                              <Ionicons name="remove" size={22} color={colors.textOnDark} />
                            </TouchableOpacity>
                            <Text style={styles.resultQuantityValue}>{quantity}</Text>
                            <TouchableOpacity
                              style={styles.resultQuantityButton}
                              onPress={handleAddMinifigure}
                              accessibilityRole="button" accessibilityLabel="Add another copy"
                            >
                              <Ionicons name="add" size={22} color={colors.textOnDark} />
                            </TouchableOpacity>
                          </View>
                        </>
                      ) : (
                        <TouchableOpacity
                          style={styles.resultAddButton}
                          accessibilityRole="button"
                          onPress={handleAddMinifigure}
                        >
                          <Ionicons name="add" size={19} color={colors.textOnPrimary} />
                          <Text style={styles.resultAddText}>Add to Collection</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                </View>

              </>
            ) : cameraReady && scannedCode ? (
              <View style={[styles.identificationCard, { borderColor: colors.primary }]}>
                <Text style={styles.unknownTitle}>Unknown collectible</Text>
                <Text style={styles.scannerHelpText}>
                  No match in the current catalog. Try another box.
                </Text>
                <Text selectable style={styles.unknownCode}>Code: {scannedCode}</Text>
              </View>
            ) : (
              <View style={styles.identificationCard}>
                <Text style={styles.scannerHelpTitle}>Scan a box</Text>
                <Text style={styles.scannerHelpText}>
                  Aim at the small square Data Matrix code on the bottom of the box.
                  The identified collectible and set progress will appear here.
                </Text>
              </View>
            )}
          </ScrollView>
          {cameraReady && scanResult ? (
            <TouchableOpacity
              style={styles.setProgressCard}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={`View ${seriesLabel} set progress, ${ownedUnique} of ${seriesTotal} collected`}
              accessibilityState={{ expanded: setDrawerOpen }}
              onPress={openSetDrawer}
            >
              <View style={styles.setProgressHeader}>
                <Text style={styles.setProgressTitle}>Set progress</Text>
                <View style={styles.setProgressAction}>
                  <Text style={styles.setProgressCount}>{ownedUnique}/{seriesTotal}</Text>
                  <Ionicons name="chevron-up" size={20} color={colors.primary} />
                </View>
              </View>
              <View
                style={styles.setProgressTrack}
                accessibilityRole="progressbar"
                accessibilityLabel={`${seriesLabel} collection progress`}
                accessibilityValue={{ min: 0, max: Math.max(1, seriesTotal), now: ownedUnique }}
              >
                <View style={[styles.setProgressFill, {
                  width: completionWidth,
                  backgroundColor: remaining === 0 && seriesTotal > 0 ? colors.success : colors.primary,
                }]} />
              </View>
              <Text style={styles.setProgressCaption}>
                {seriesTotal > 0 && remaining === 0
                  ? "Set complete!"
                  : `${remaining} remaining · ${ownedUnique} collected`}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <Modal
        visible={setDrawerOpen && !!scanResult}
        transparent
        animationType="slide"
        onRequestClose={closeSetDrawer}
      >
        <View style={styles.setDrawerBackdrop}>
          <TouchableOpacity
            style={styles.setDrawerScrim}
            activeOpacity={1}
            accessibilityRole="button"
            accessibilityLabel="Close set progress"
            onPress={closeSetDrawer}
          />
          <SafeAreaView
            edges={["bottom", "left", "right"]}
            style={styles.setDrawerPanel}
            accessibilityViewIsModal
          >
            <View style={styles.setDrawerHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.setDrawerTitle}>{seriesLabel}</Text>
                {series?.name && setNumber ? (
                  <Text style={styles.setProgressCaption}>Set {setNumber}</Text>
                ) : null}
              </View>
              <TouchableOpacity
                style={styles.setDrawerClose}
                onPress={closeSetDrawer}
                accessibilityRole="button"
                accessibilityLabel="Close set progress"
              >
                <Ionicons name="close" size={24} color={colors.textOnDark} />
              </TouchableOpacity>
            </View>
            <View style={styles.setDrawerSummary}>
              <View style={styles.setProgressHeader}>
                <Text style={styles.setProgressTitle}>Set progress</Text>
                <Text style={styles.setProgressCount}>{ownedUnique}/{seriesTotal}</Text>
              </View>
              <View style={styles.setProgressTrack}
                accessibilityRole="progressbar"
                accessibilityLabel={`${seriesLabel} collection progress`}
                accessibilityValue={{ min: 0, max: Math.max(1, seriesTotal), now: ownedUnique }}
              >
                <View style={[styles.setProgressFill, {
                  width: completionWidth,
                  backgroundColor: remaining === 0 && seriesTotal > 0 ? colors.success : colors.primary,
                }]} />
              </View>
              <Text style={styles.setProgressCaption}>
                {seriesTotal > 0 && remaining === 0
                  ? "Set complete!"
                  : `${remaining} remaining · ${ownedUnique} collected`}
              </Text>
            </View>
            <ScrollView
              style={styles.setDrawerScroll}
              contentContainerStyle={styles.setDrawerContent}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.setGrid}>
                {setFigures.map((figure) => {
                  const owned = (quantities.get(figure.id) ?? 0) > 0;
                  const scanned = figure.id === scanResult?.id;
                  return (
                    <View
                      key={figure.id}
                      accessible
                      accessibilityLabel={`${figure.name}, ${owned ? "collected" : "missing"}${scanned ? ", currently scanned" : ""}`}
                      style={[styles.setTile, scanned && { borderColor: accent }]}
                    >
                      <View style={styles.setTileImageRow}>
                        <FigureImage figure={figure} small />
                        <Ionicons
                          name={owned ? "checkmark-circle" : "ellipse-outline"}
                          color={owned ? colors.success : colors.textSecondaryOnDark}
                          size={17}
                        />
                      </View>
                      <Text style={styles.setTileName} numberOfLines={3}>{figure.name}</Text>
                      <Text style={[styles.setTileStatus, owned && styles.setTileOwned]}>
                        {owned ? "Collected" : "Missing"}
                      </Text>
                    </View>
                  );
                })}
              </View>
              {seriesTotal > setFigures.length && (
                <Text style={styles.setProgressCaption}>
                  {seriesTotal - setFigures.length} figures are not in the cached catalog yet.
                </Text>
              )}
            </ScrollView>
            <TouchableOpacity
              style={styles.setDrawerResume}
              accessibilityRole="button"
              onPress={closeSetDrawer}
            >
              <Text style={styles.resultAddText}>Continue scanning</Text>
            </TouchableOpacity>
          </SafeAreaView>
        </View>
      </Modal>

      <CameraSettingsSheet
        visible={showSettings}
        onClose={() => setShowSettings(false)}
        continuousScan={continuousScan}
        setContinuousScan={setContinuousScan}
        haptics={hapticsEnabled}
        setHaptics={setHapticsEnabled}
      />
    </SafeAreaView>
  );
}