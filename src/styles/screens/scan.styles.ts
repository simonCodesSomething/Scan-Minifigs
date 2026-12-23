import { StyleSheet } from "react-native";

import { colors } from "@/styles/colors";
import { spacing } from "@/styles/spacing";
import { theme } from "@/styles/theme";
import { typography } from "@/styles/typography";

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.black,
  },

  /* ---------- Permission ---------- */

  permissionContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: spacing.xxxl,
    backgroundColor: colors.background,
  },

  permissionTitle: {
    ...typography.title,
    color: colors.text,
    marginBottom: spacing.md,
    textAlign: "center",
  },

  permissionText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: 28,
  },

  permissionButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 30,
    paddingVertical: spacing.md + 2,
    borderRadius: theme.radius.round,
  },

  permissionButtonText: {
    ...typography.bodyBold,
    color: colors.white,
  },

  /* ---------- Camera ---------- */

  camera: {
    ...StyleSheet.absoluteFill,
  },

  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "transparent",
    justifyContent: "center",
    alignItems: "center",
  },

  /* ---------- Header ---------- */

  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: 60,
    paddingBottom: spacing.xl,
  },

  headerTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  title: {
    ...typography.title,
    color: colors.white,
  },

  subtitle: {
    ...typography.caption,
    color: colors.textMuted,
  },

  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surfaceCardDark,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: theme.radius.round,
  },

  statusDot: {
    width: 8,
    height: 8,
    borderRadius: theme.radius.round,
    marginRight: spacing.sm,
  },

  statusText: {
    ...typography.smallMedium,
    color: colors.white,
    fontWeight: "600",
  },

  /* ---------- Scan Frame ---------- */

  scanFrame: {
    position: "absolute",
    top: "50%",
    left: "50%",
    width: 260,
    height: 260,
    marginLeft: -130,
    marginTop: -130,
  },

  cornerTopLeft: {
    position: "absolute",
    width: 45,
    height: 45,
    borderTopWidth: 5,
    borderLeftWidth: 5,
    borderColor: colors.primary,
    borderTopLeftRadius: theme.radius.md,
  },

  cornerTopRight: {
    position: "absolute",
    right: 0,
    width: 45,
    height: 45,
    borderTopWidth: 5,
    borderRightWidth: 5,
    borderColor: colors.primary,
    borderTopRightRadius: theme.radius.md,
  },

  cornerBottomLeft: {
    position: "absolute",
    bottom: 0,
    width: 45,
    height: 45,
    borderBottomWidth: 5,
    borderLeftWidth: 5,
    borderColor: colors.primary,
    borderBottomLeftRadius: theme.radius.md,
  },

  cornerBottomRight: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 45,
    height: 45,
    borderBottomWidth: 5,
    borderRightWidth: 5,
    borderColor: colors.primary,
    borderBottomRightRadius: theme.radius.md,
  },

  /* ---------- Floating Controls ---------- */

  controls: {
    position: "absolute",
    bottom: 36,
    left: spacing.xl,
    right: spacing.xl,

    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  controlButton: {
    width: 56,
    height: 56,
    borderRadius: theme.radius.round,
    backgroundColor: colors.cameraControlOverlay,
    justifyContent: "center",
    alignItems: "center",
  },

  scanButton: {
    width: 84,
    height: 84,
    borderRadius: theme.radius.round,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",

    shadowColor: colors.black,
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: {
      width: 0,
      height: 6,
    },

    elevation: 12,
  },

  /* ---------- Scan Result Card ---------- */

  resultCard: {
    position: "absolute",
    top: "50%",
    left: spacing.xl,
    right: spacing.xl,
    marginTop: 145,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surfaceCardDark,
    borderRadius: theme.radius.lg,
    borderWidth: theme.borderWidth.thin,
    borderColor: colors.surfaceIcon,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    minHeight: 96,
  },

  resultImage: {
    width: 72,
    height: 72,
    backgroundColor: colors.white,
    borderRadius: theme.radius.md,
  },

  resultInfo: {
    flex: 1,
    marginLeft: spacing.lg,
    justifyContent: "center",
    alignItems: "center",
  },

  resultTitle: {
    ...typography.subheading,
    color: colors.white,
    textAlign: "center",
    marginBottom: 10,
    width: "100%",
    flexShrink: 1,
  },

  resultSubtitle: {
    ...typography.caption,
    color: colors.textSecondaryOnDark,
    textAlign: "center",
    marginTop: 2,
    marginBottom: 10,
  },

  resultCode: {
    marginTop: spacing.sm,
    ...typography.caption,
    color: colors.scanCode,
    fontFamily: "monospace",
  },

  /* ---------- Instructions ---------- */

  instructions: {
    position: "absolute",
    bottom: 255,
    left: spacing.xxxl,
    right: spacing.xxxl,
    textAlign: "center",
    color: colors.white,
    fontSize: 15,
    lineHeight: 22,
    backgroundColor: colors.cameraInstructionOverlay,
    paddingVertical: 10,
    paddingHorizontal: spacing.lg,
    borderRadius: theme.radius.md,
  },

  /* ---------- Collection ---------- */

  addButton: {
    marginTop: 0,
    backgroundColor: colors.primary,
    borderRadius: theme.radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },

  addButtonText: {
    ...typography.bodyBold,
    color: colors.textOnPrimary,
  },

  collectionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
  },

  collectionText: {
    ...typography.captionMedium,
    color: colors.white,
  },

  addCircleButton: {
    width: 36,
    height: 36,
    borderRadius: theme.radius.round,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },

  quantityRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },

  ownedText: {
    ...typography.captionMedium,
    color: colors.white,
  },

  quantityButton: {
    width: 34,
    height: 34,
    borderRadius: theme.radius.round,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },

  quantityText: {
    width: 42,
    textAlign: "center",
    fontSize: 24,
    fontWeight: "700",
    color: colors.white,
  },

  // Full-screen camera with floating controls and compact result overlays.
  scannerContainer: { flex: 1, backgroundColor: colors.backgroundDark },
  cameraRegion: {
    flex: 1,
    overflow: "hidden",
    backgroundColor: colors.black,
  },
  scannerToolbar: {
    position: "absolute",
    top: 8,
    left: 12,
    right: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cameraStatus: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: colors.cameraControlOverlay,
    borderRadius: 10,
    paddingHorizontal: 10,
    minHeight: 44,
  },
  cameraStatusDot: { width: 8, height: 8, borderRadius: 4 },
  cameraStatusText: {
    color: colors.textLightOnDark,
    fontSize: 13,
    marginTop: 2,
  },
  toolbarButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceCardDark,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.borderDark,
  },
  toolbarButtonActive: {
    borderColor: colors.primary,
    backgroundColor: colors.surfaceIcon,
  },
  floatingResultStack: {
    position: "absolute",
    bottom: 12,
    left: 12,
    right: 12,
    maxHeight: "48%",
    gap: 8,
  },
  resultScroll: { flexGrow: 0, flexShrink: 1 },
  resultContent: { gap: 8 },
  identificationCard: {
    backgroundColor: colors.surfaceCardDark,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borderDark,
    padding: 12,
    gap: 10,
  },
  identifiedRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    alignSelf: "stretch",
  },
  identifiedLabel: {
    color: colors.success,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.2,
    flexShrink: 1,
    textAlign: "center",
  },
  identifiedDetails: {
    flexDirection: "row",
    alignItems: "flex-end",
    alignSelf: "stretch",
    width: "100%",
    gap: 12,
  },
  identificationImageBox: {
    width: "38%",
    maxWidth: 148,
    aspectRatio: 0.9,
    borderRadius: 8,
    padding: 4,
    flexShrink: 0,
    alignSelf: "flex-end",
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  containedFigureImage: { width: "100%", height: "100%" },
  identifiedInfo: {
    flexBasis: 0,
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  identifiedName: {
    color: colors.textOnDark,
    fontSize: 20,
    fontWeight: "800",
    textAlign: "center",
    width: "100%",
    flexShrink: 1,
  },
  identifiedSeries: {
    color: colors.primary,
    fontSize: 13,
    width: "100%",
    textAlign: "center",
  },
  ownedStatus: {
    color: colors.success,
    fontWeight: "700",
    fontSize: 13,
    width: "100%",
    textAlign: "center",
  },
  resultAddButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: colors.primary,
    borderRadius: 8,
    minHeight: 44,
    paddingHorizontal: 8,
    paddingVertical: 8,
    alignSelf: "stretch",
  },
  resultAddText: {
    color: colors.textOnPrimary,
    fontSize: 14,
    fontWeight: "800",
    flexShrink: 1,
    textAlign: "center",
  },
  resultQuantityRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  resultQuantityButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 9,
    backgroundColor: colors.surfaceIcon,
    borderWidth: 1,
    borderColor: colors.borderDark,
  },
  resultQuantityValue: {
    color: colors.textOnDark,
    fontSize: 20,
    fontWeight: "800",
    minWidth: 30,
    textAlign: "center",
  },
  setProgressCard: {
    flexShrink: 0,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.surfaceCardDark,
    borderWidth: 1,
    borderColor: colors.borderDark,
    gap: 9,
  },
  setProgressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  setProgressTitle: {
    color: colors.textOnDark,
    fontWeight: "800",
    fontSize: 16,
  },
  setProgressCount: { color: colors.primary, fontWeight: "800", fontSize: 16 },
  setProgressTrack: {
    height: 8,
    borderRadius: 8,
    overflow: "hidden",
    backgroundColor: colors.surfaceIcon,
  },
  setProgressFill: {
    height: "100%",
    borderRadius: 8,
    backgroundColor: colors.primary,
  },
  setProgressCaption: {
    color: colors.textSecondaryOnDark,
    fontSize: 12,
    lineHeight: 18,
  },
  setGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  setTile: {
    flexBasis: "47%",
    flexGrow: 1,
    flexShrink: 0,
    minHeight: 118,
    backgroundColor: colors.backgroundDark,
    borderRadius: 8,
    padding: 8,
    gap: 5,
    borderWidth: 1,
    borderColor: colors.borderDark,
  },
  setTileImageRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  setFigureImageBox: {
    width: 52,
    height: 58,
    padding: 3,
    backgroundColor: colors.white,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  setTileName: {
    color: colors.textOnDark,
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 16,
  },
  setTileStatus: {
    color: colors.textSecondaryOnDark,
    fontSize: 11,
    fontWeight: "600",
  },
  setTileOwned: { color: colors.success },
  unknownTitle: { color: colors.primary, fontWeight: "800", fontSize: 17 },
  unknownCode: { color: colors.textSecondaryOnDark, fontSize: 12 },
  scannerHelpTitle: {
    color: colors.textOnDark,
    fontWeight: "800",
    fontSize: 17,
  },
  scannerHelpText: {
    color: colors.textLightOnDark,
    fontSize: 14,
    lineHeight: 21,
  },

  setProgressAction: { flexDirection: "row", alignItems: "center", gap: 6 },
  setDrawerBackdrop: { flex: 1, justifyContent: "flex-end" },
  setDrawerScrim: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  setDrawerPanel: {
    height: "76%",
    backgroundColor: colors.backgroundDark,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 1,
    borderColor: colors.borderDark,
    overflow: "hidden",
  },
  setDrawerHeader: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  setDrawerTitle: { color: colors.textOnDark, fontSize: 20, fontWeight: "800" },
  setDrawerClose: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceCardDark,
    alignItems: "center",
    justifyContent: "center",
  },
  setDrawerSummary: { paddingHorizontal: 16, paddingBottom: 12, gap: 9 },
  setDrawerScroll: { flex: 1 },
  setDrawerContent: { paddingHorizontal: 16, paddingBottom: 16, gap: 12 },
  setDrawerResume: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    minHeight: 46,
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 12,
    padding: 10,
  },
});
