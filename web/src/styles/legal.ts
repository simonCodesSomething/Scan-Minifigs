import { StyleSheet } from "react-native";
import { colors as c } from "./theme";

export const legalStyles = StyleSheet.create({
  container: {
    width: "100%",
    maxWidth: 900,
    alignSelf: "center",
    gap: 24,
  },

  intro: {
    gap: 10,
    paddingVertical: 12,
  },

  section: {
    gap: 12,
  },

  card: {
    backgroundColor: c.panel,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 12,
    padding: 20,
    gap: 12,
  },

  paragraph: {
    color: c.muted,
    fontSize: 15,
    lineHeight: 25,
  },

  option: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: c.panel,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 12,
    padding: 16,
    gap: 14,
  },

  optionIcon: {
    width: 46,
    height: 46,
    borderRadius: 10,
    backgroundColor: "#154575",
    alignItems: "center",
    justifyContent: "center",
  },

  optionSymbol: {
    fontSize: 23,
    fontWeight: "700",
    color: c.blue,
  },

  optionContent: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },

  optionTitle: {
    color: c.text,
    fontSize: 17,
    fontWeight: "700",
  },

  chevron: {
    color: c.blue,
    fontSize: 24,
  },

  updated: {
    color: c.blue,
    fontSize: 13,
    fontWeight: "600",
    marginTop: 4,
  },

  link: {
    color: c.blue,
    fontWeight: "600",
    textDecorationLine: "underline",
  },

  bullet: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    paddingLeft: 6,
  },

  bulletSymbol: {
    color: c.blue,
    fontSize: 15,
    lineHeight: 25,
  },

  bulletContent: {
    flex: 1,
    minWidth: 0,
  },

  callout: {
    backgroundColor: "#10365D",
    borderWidth: 1,
    borderColor: c.blue,
    borderRadius: 14,
    padding: 22,
    gap: 12,
  },

  button: {
    alignSelf: "flex-start",
    backgroundColor: "#154575",
    borderRadius: 8,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },

  buttonText: {
    color: c.text,
    fontSize: 14,
    fontWeight: "700",
  },
});
