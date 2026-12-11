import { StyleSheet } from "react-native";
import { colors as c } from "./theme";

export const homeStyles = StyleSheet.create({
  // Hero section

  hero: {
    flexDirection: "row",
    alignItems: "center",
    gap: 32,
    paddingVertical: 24,
  },

  heroMobile: {
    flexDirection: "column",
    alignItems: "stretch",
    gap: 24,
    paddingVertical: 8,
  },

  heroContent: {
    flex: 1,
    gap: 18,
    minWidth: 0,
  },

  heroContentMobile: {
    flex: undefined,
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: "auto",
    width: "100%",
  },

  heroTitle: {
    color: c.text,
    fontSize: 48,
    lineHeight: 54,
    fontWeight: "800",
    letterSpacing: -1.5,
  },

  heroTitleMobile: {
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.8,
  },

  heroDescription: {
    color: c.muted,
    fontSize: 18,
    lineHeight: 28,
    maxWidth: 550,
  },

  heroActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 12,
  },

  platformNote: {
    color: c.muted,
    fontSize: 12,
  },

  // Feature rows

  features: {
    gap: 18,
    marginTop: 12,
  },

  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },

  featureIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#10365D",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  featureSymbol: {
    color: c.blue,
    fontSize: 25,
    fontWeight: "700",
  },

  featureContent: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },

  // Illustrative phone preview

  heroArt: {
    flex: 0.85,
    minHeight: 440,
    alignItems: "center",
    justifyContent: "center",
    gap: 20,
  },

  heroArtMobile: {
    flex: undefined,
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: "auto",
    width: "100%",
    minHeight: 360,
  },

  glow: {
    position: "absolute",
    width: 310,
    height: 310,
    maxWidth: "100%",
    borderRadius: 155,
    backgroundColor: "#123D6A",
    opacity: 0.45,
  },

  phone: {
    width: 250,
    backgroundColor: "#071421",
    borderWidth: 3,
    borderColor: "#456580",
    borderRadius: 32,
    padding: 13,
    gap: 18,
    transform: [{ rotate: "8deg" }],
  },

  phoneMobile: {
    width: 220,
    maxWidth: "100%",
    transform: [{ rotate: "0deg" }],
  },

  notch: {
    width: 78,
    height: 8,
    backgroundColor: "#020812",
    borderRadius: 10,
    alignSelf: "center",
  },

  phoneTitle: {
    color: c.text,
    fontSize: 13,
    fontWeight: "700",
    textAlign: "center",
  },

  scanWindow: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: "#38BDF8",
    backgroundColor: "#102F50",
    overflow: "hidden",
  },

  scanLogo: {
    width: "100%",
    height: "100%",
  },

  scanResult: {
    backgroundColor: "#10323E",
    borderRadius: 10,
    padding: 12,
    gap: 5,
  },

  scanResultTitle: {
    color: c.green,
    fontSize: 12,
    fontWeight: "700",
  },

  scanResultText: {
    color: c.text,
    fontSize: 11,
  },

  // Latest scannable series spotlight

  spotlight: {
    width: "100%",
    borderWidth: 1,
    borderTopWidth: 5,
    borderRadius: 16,
    padding: 18,
    gap: 24,
    flexDirection: "row",
    alignItems: "center",
  },

  spotlightMobile: {
    flexDirection: "column",
    alignItems: "stretch",
    gap: 20,
    padding: 14,
  },

  spotlightImage: {
    flex: 1.2,
    minWidth: 0,
  },

  spotlightContent: {
    flex: 1,
    minWidth: 0,
    gap: 12,
  },

  // Reset desktop flex sizing on mobile.
  // Allows the image and text to occupy their
  // natural heights without overlapping.

  spotlightMobileContent: {
    flex: undefined,
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: "auto",
    width: "100%",
    height: "auto",
    alignSelf: "stretch",
  },

  spotlightTitle: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: "800",
    color: c.text,
  },

  spotlightMeta: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
  },

  spotlightButton: {
    alignSelf: "flex-start",
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
  },

  spotlightButtonText: {
    fontSize: 14,
    fontWeight: "700",
  },

  // Homepage sections

  section: {
    gap: 16,
    marginVertical: 8,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 12,
  },

  sectionIntro: {
    gap: 7,
    minWidth: 0,
    flexShrink: 1,
  },

  // Browse all series button

  browseButton: {
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 9,
    padding: 14,
    alignItems: "center",
    justifyContent: "center",
  },

  browseButtonText: {
    color: c.blue,
    fontSize: 14,
    fontWeight: "700",
    textAlign: "center",
  },

  // Scanning instructions

  stepNumber: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#154575",
    alignItems: "center",
    justifyContent: "center",
  },

  stepNumberText: {
    color: "#9DD8FF",
    fontSize: 16,
    fontWeight: "800",
  },

  stepCard: {
    minHeight: 150,
    padding: 18,
    gap: 12,
  },

  // Loading state

  loading: {
    padding: 32,
    alignItems: "center",
    gap: 12,
  },

  // Error state

  error: {
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.panel,
    padding: 18,
    borderRadius: 12,
    gap: 10,
  },

  // Compatibility disclaimer

  disclaimer: {
    fontSize: 12,
    lineHeight: 19,
    color: c.muted,
    textAlign: "center",
  },
});
