
import { Ionicons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";
import { useIsFocused } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Linking,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Minifigure } from "@/models/minifigure";
import { trackEvent } from "@/services/analytics";
import { recordSuccessfulScanForReview } from "@/services/appReview";
import { useCollectionStore } from "@/store/collectionStore";
import { useMinifigureStore } from "@/store/minifigureStore";
import { styles } from "@/styles/screens/scan.styles";
import CameraSettingsSheet from "../components/cameraSettingsSheet";

const CAMERA_START_TIMEOUT_MS = 15000;

export default function ScanScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const isFocused = useIsFocused();

  const addScan = useCollectionStore((state) => state.addScan);
  const collection = useCollectionStore((state) => state.collection);
  const addScanToHistory = useCollectionStore((state) => state.addScanToHistory);
  const increment = useCollectionStore((state) => state.increment);
  const decrement = useCollectionStore((state) => state.decrement);

  const lookupDataMatrix = useMinifigureStore((state) => state.lookupDataMatrix);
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

  const alreadyOwned =
    scanResult != null &&
    collection.some((item) => item.id === scanResult.id);

  const ownedItem = collection.find(
    (item) => item.id === scanResult?.id,
  );

  const onBarcodeScanned = ({ data }: { data: string }) => {
    if (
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
          code,
        });
      }

      if (hapticsEnabled) {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Error,
        ).catch(() => { });
      }
    }
  };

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
    <View style={{ flex: 1, backgroundColor: "black" }}>
      {isFocused && (
        <CameraView
          key={cameraAttempt}
          style={{ flex: 1 }}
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
          onBarcodeScanned={
            cameraReady ? onBarcodeScanned : undefined
          }
        />
      )}

      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: "transparent",
        }}
        pointerEvents="box-none"
      >
        {!cameraReady && isFocused ? (
          <View
            style={{
              flex: 1,
              justifyContent: "center",
              alignItems: "center",
            }}
            pointerEvents="none"
          >
            <ActivityIndicator size="large" color="#FBBF24" />
            <Text style={{ color: "white", marginTop: 12 }}>
              Starting camera...
            </Text>
          </View>
        ) : (
          <View style={styles.scanFrame} pointerEvents="none">
            <View style={styles.cornerTopLeft} />
            <View style={styles.cornerTopRight} />
            <View style={styles.cornerBottomLeft} />
            <View style={styles.cornerBottomRight} />
          </View>
        )}

        {cameraReady && (scanResult || scannedCode) && (
          <View style={styles.resultCard}>
            {scanResult ? (
              <>
                <Image
                  source={{ uri: scanResult.image }}
                  style={styles.resultImage}
                  resizeMode="contain"
                />

                <View style={styles.resultInfo}>
                  <Text
                    key={scanResult.id}
                    style={styles.resultTitle}
                    numberOfLines={2}
                  >
                    {scanResult.name}
                  </Text>

                  <View style={styles.quantityRow}>
                    <TouchableOpacity
                      style={styles.quantityButton}
                      onPress={() => {
                        if (alreadyOwned) {
                          decrement(scanResult.id);
                        }
                      }}
                      disabled={!alreadyOwned}
                    >
                      <Ionicons
                        name="remove"
                        size={20}
                        color={alreadyOwned ? "#111827" : "#9CA3AF"}
                      />
                    </TouchableOpacity>

                    <Text style={styles.quantityText}>
                      {ownedItem?.quantity ?? 0}
                    </Text>

                    <TouchableOpacity
                      style={styles.quantityButton}
                      onPress={handleAddMinifigure}
                    >
                      <Ionicons
                        name="add"
                        size={20}
                        color="#111827"
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              </>
            ) : (
              <>
                <Ionicons
                  name="close-circle"
                  size={48}
                  color="#FF5252"
                />
                <View style={styles.resultInfo}>
                  <Text style={styles.resultTitle} numberOfLines={2}>
                    Unknown Minifigure
                  </Text>
                  <Text style={styles.resultCode}>
                    Data Matrix: {scannedCode}
                  </Text>
                </View>
              </>
            )}
          </View>
        )}

        <View style={styles.controls}>
          <TouchableOpacity
            style={styles.controlButton}
            onPress={toggleFlash}
          >
            <Ionicons
              name={flashEnabled ? "flash" : "flash-off"}
              size={28}
              color="#FFF"
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.controlButton}
            onPress={() => setShowSettings(true)}
          >
            <Ionicons
              name="ellipsis-vertical-circle-sharp"
              size={28}
              color="#FFF"
            />
          </TouchableOpacity>
        </View>
      </View>

      <CameraSettingsSheet
        visible={showSettings}
        onClose={() => setShowSettings(false)}
        continuousScan={continuousScan}
        setContinuousScan={setContinuousScan}
        haptics={hapticsEnabled}
        setHaptics={setHapticsEnabled}
      />
    </View>
  );
}
