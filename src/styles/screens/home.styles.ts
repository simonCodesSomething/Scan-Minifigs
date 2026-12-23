import { StyleSheet } from "react-native";

import { colors } from "@/styles/colors";
import { spacing } from "@/styles/spacing";
import { theme } from "@/styles/theme";
import { typography } from "@/styles/typography";

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.backgroundDark,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },

  // Scrollable Home content
  scrollView: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },

  // Anchored Home advertisement
  anchoredAdContainer: {
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    backgroundColor: colors.backgroundDark,
  },

  // Catalog loading and error states
  catalogStatusContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: spacing.xl,
    gap: spacing.lg,
  },
  catalogStatusTitle: {
    color: colors.textOnDark,
    fontSize: 20,
    fontWeight: "700",
    textAlign: "center",
  },
  catalogStatusDescription: {
    color: colors.textSecondaryOnDark,
    fontSize: 14,
    lineHeight: 22,
    textAlign: "center",
  },
  catalogRetryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xxl,
    paddingVertical: 12,
    minHeight: 48,
    borderRadius: theme.radius.lg,
    marginTop: spacing.sm,
    gap: spacing.sm,
  },
  catalogRetryText: {
    color: colors.textOnPrimary,
    fontSize: 15,
    fontWeight: "700",
  },

  // Header
  header: {
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: 30,
    fontWeight: "800",
    color: colors.textOnDark,
  },
  subtitle: {
    marginTop: spacing.xs,
    fontSize: 17,
    lineHeight: 24,
    color: colors.textSecondaryOnDark,
  },

  // Scan Card
  scanCard: {
    backgroundColor: colors.surfaceDark,
    borderRadius: theme.radius.xl,
    padding: spacing.lg,
    marginBottom: spacing.xxl,
    borderWidth: theme.borderWidth.thin,
    borderColor: colors.borderDark,
  },
  scanCardContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  scanHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  scanIconContainer: {
    width: 60,
    height: 60,
    borderRadius: theme.radius.lg,
    backgroundColor: colors.surfaceDarker,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  scanIconBadge: {
    position: "absolute",
    right: -4,
    bottom: -4,
    width: 24,
    height: 24,
    borderRadius: theme.radius.round,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: theme.borderWidth.medium,
    borderColor: colors.surfaceDark,
  },
  scanTextContainer: {
    flex: 1,
    marginLeft: spacing.md + 2,
  },
  scanTitle: {
    ...typography.subheading,
    color: colors.textOnDark,
    marginBottom: spacing.xs,
  },
  scanSubtitle: {
    fontSize: 14,
    lineHeight: 19,
    color: colors.textMutedOnDark,
    paddingRight: spacing.sm,
  },
  scanArrow: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.round,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  scanButtonText: {
    ...typography.bodyBold,
    color: colors.white,
    marginLeft: spacing.sm,
  },
  scanAction: {
    height: 46,
    marginTop: spacing.lg,
    borderRadius: theme.radius.lg - 3,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  scanActionText: {
    marginLeft: spacing.sm,
    ...typography.captionBold,
    color: colors.textOnPrimary,
  },

  // Sections
  section: {
    marginBottom: spacing.xxl,
  },
  sectionTitle: {
    ...typography.heading,
    color: colors.textOnDark,
    marginBottom: spacing.md + 2,
  },

  // Placeholder
  placeholderCard: {
    backgroundColor: colors.surfaceCardDark,
    borderRadius: theme.radius.xl,
    padding: spacing.xl,
  },
  placeholderText: {
    color: colors.textLightOnDark,
    ...typography.body,
    textAlign: "center",
  },

  // Collection Progress
  progressCard: {
    backgroundColor: colors.surfaceCardDark,
    borderRadius: theme.radius.xl,
    padding: spacing.xxl - 2,
    alignItems: "center",
  },
  progressNumber: {
    color: colors.primary,
    fontSize: 46,
    fontWeight: "800",
  },
  progressLabel: {
    color: colors.textLightOnDark,
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
    fontSize: 17,
  },
  progressBackground: {
    width: "100%",
    height: 10,
    backgroundColor: colors.surfaceIcon,
    borderRadius: theme.radius.round,
    overflow: "hidden",
  },
  progressFill: {
    width: "42%",
    height: "100%",
    backgroundColor: colors.success,
    borderRadius: theme.radius.round,
  },
  progressPercent: {
    color: colors.textSecondaryOnDark,
    marginTop: spacing.md,
    fontWeight: "600",
  },

  // Recent Discoveries
  recentCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.surfaceCardDark,
    borderRadius: 12,
    borderWidth: theme.borderWidth.thin,
    borderColor: colors.borderDark,
    padding: 12,
    marginBottom: spacing.sm + 2,
  },
  recentImageBox: {
    width: "38%",
    maxWidth: 148,
    aspectRatio: 0.9,
    borderRadius: 8,
    padding: 4,
    flexShrink: 0,
    alignSelf: "center",
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  recentImage: {
    width: "100%",
    height: "100%",
    resizeMode: "contain",
  },
  recentInfo: {
    flexBasis: 0,
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  recentName: {
    color: colors.textOnDark,
    fontSize: 20,
    fontWeight: "800",
    width: "100%",
    textAlign: "center",
  },
  recentSeries: {
    color: colors.primary,
    fontSize: 13,
    width: "100%",
    textAlign: "center",
  },
  recentSetProgress: {
    width: "100%",
    marginTop: 4,
    gap: 5,
  },
  recentSetProgressHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  recentSetProgressLabel: {
    color: colors.textOnDark,
    fontSize: 12,
    fontWeight: "700",
    flexShrink: 1,
  },
  recentSetProgressCount: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: "800",
  },
  recentSetProgressTrack: {
    height: 7,
    borderRadius: 8,
    backgroundColor: colors.surfaceIcon,
    overflow: "hidden",
  },
  recentSetProgressFill: {
    height: "100%",
    backgroundColor: colors.primary,
    borderRadius: 8,
  },
  recentSetProgressComplete: {
    backgroundColor: colors.success,
  },
  recentSetProgressCaption: {
    color: colors.textSecondaryOnDark,
    fontSize: 11,
    textAlign: "center",
  },
  recentQuantity: {
    color: colors.primary,
    fontSize: 20,
    fontWeight: "700",
  },
  progressDivider: {
    height: 1,
    width: "100%",
    backgroundColor: colors.borderDark,
    marginTop: spacing.md,
  },
  favoritesCount: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  favoritesCountText: {
    color: colors.textLightOnDark,
    fontSize: 14,
    fontWeight: "600",
  },

  // Application Updates
  updateSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    marginBottom: spacing.md + 2,
  },
  updateSectionTitle: {
    flex: 1,
    marginBottom: 0,
  },
  updateCounter: {
    color: colors.textSecondaryOnDark,
    fontSize: 12,
    fontWeight: "600",
  },
  updateCarousel: {
    flexGrow: 0,
  },
  updateCarouselContent: {
    alignItems: "flex-start",
  },
  updatePage: {
    alignSelf: "flex-start",
  },
  updateMeasureContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    opacity: 0,
  },
  updateCard: {
    backgroundColor: colors.surfaceCardDark,
    borderRadius: theme.radius.xl,
    padding: spacing.xl,
  },
  updateHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginBottom: 12,
  },
  updateCategoryBadge: {
    backgroundColor: "#334155",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  updateCategoryText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  updateDate: {
    color: colors.textSecondaryOnDark,
    fontSize: 12,
  },
  updateTitle: {
    color: colors.textOnDark,
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 8,
  },
  updateDescription: {
    color: colors.textLightOnDark,
    fontSize: 14,
    lineHeight: 21,
  },
  updatePagination: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: spacing.sm,
  },
  updateDotButton: {
    minWidth: 32,
    minHeight: 44,
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  updateDot: {
    width: 7,
    height: 7,
    borderRadius: theme.radius.round,
    backgroundColor: colors.borderDark,
  },
  updateDotActive: {
    width: 20,
    backgroundColor: colors.primary,
  },
  updateLoadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  updateStatusText: {
    flex: 1,
    color: colors.textLightOnDark,
    ...typography.body,
  },
  updateRefreshNotice: {
    color: colors.textSecondaryOnDark,
    fontSize: 12,
    lineHeight: 18,
    marginTop: spacing.sm,
    textAlign: "center",
  },
});
