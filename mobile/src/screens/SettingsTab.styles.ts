import { StyleSheet } from "react-native";
import type { Theme } from "../theme/theme";
import { homePalette } from "../components/home/homePalette";

export const makeSettingsStyles = (theme: Theme) => {
  const p = homePalette(theme);
  const { f, s } = theme.m;
  const large = theme.m.isLargeText;
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: p.paper },
    container: { width: "100%", maxWidth: theme.m.maxContentWidth, alignSelf: "center", paddingHorizontal: theme.m.gutter, paddingTop: s(10), paddingBottom: s(28), gap: s(14) },
    card: { borderRadius: 24, backgroundColor: p.deck, borderWidth: 1, borderColor: p.rule, padding: s(16), gap: s(14) },
    cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
    headerCopy: { flex: 1, minWidth: 0 },
    cardKicker: { color: p.accent, fontSize: f(12), fontWeight: "800", textTransform: "uppercase", letterSpacing: 1.2 },
    cardTitle: { marginTop: 4, color: p.ink, fontSize: f(20), lineHeight: f(26), fontWeight: "800" },
    themeOptions: { flexDirection: large ? "column" : "row", gap: 6, padding: 4, borderRadius: 18, backgroundColor: p.accentSoft },
    themeItem: { flex: large ? undefined : 1 },
    themeButton: { minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 10, borderRadius: 14 },
    themeButtonActive: { backgroundColor: p.deck, borderWidth: 1, borderColor: p.chipBorder },
    themeText: { color: p.inkSoft, fontSize: f(14), fontWeight: "700" },
    themeTextActive: { color: p.accent, fontWeight: "800" },
    sectionTitle: { marginBottom: 8, marginLeft: 4, color: p.inkSoft, fontSize: f(12), fontWeight: "800", letterSpacing: 1.2, textTransform: "uppercase" },
    section: { overflow: "hidden", borderRadius: 24, backgroundColor: p.deck, borderWidth: 1, borderColor: p.rule },
    row: { minHeight: 72, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
    rowIcon: { width: 42, height: 42, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: p.accentSoft },
    rowCopy: { flex: 1, minWidth: 0 },
    rowLabel: { color: p.ink, fontSize: f(15), lineHeight: f(20), fontWeight: "800" },
    rowDetail: { marginTop: 2, color: p.inkSoft, fontSize: f(13), lineHeight: f(18), fontWeight: "500" },
    rowValue: { maxWidth: 96, color: p.accent, fontSize: f(14), fontWeight: "800", textAlign: "right" },
    rowValueStacked: { maxWidth: undefined, marginTop: 4, textAlign: "left" },
    divider: { height: 1, marginLeft: 68, backgroundColor: p.rule },
    healthRow: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 10 },
    healthDot: { width: 10, height: 10, borderRadius: 5 },
    dataStatus: { marginTop: 3, color: p.ink, fontSize: f(18), lineHeight: f(24), fontWeight: "800" },
    refreshButton: { width: 48, height: 48, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: p.accentSoft },
    dataRows: { borderTopWidth: 1, borderTopColor: p.rule },
    dataRow: {
      minHeight: 48,
      flexDirection: large ? "column" : "row",
      alignItems: large ? "flex-start" : "center",
      justifyContent: "space-between",
      gap: large ? 2 : 12,
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: p.rule,
    },
    dataLabel: { color: p.inkSoft, fontSize: f(13), fontWeight: "600" },
    dataValue: { flex: large ? undefined : 1, color: p.ink, fontSize: f(13), lineHeight: f(18), fontWeight: "700", textAlign: large ? "left" : "right" },
    sourceButton: { minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 16, borderWidth: 1, borderColor: p.chipBorder, backgroundColor: p.chip },
    sourceButtonText: { color: p.ink, fontSize: f(14), fontWeight: "700" },
    footer: { alignItems: "center", paddingVertical: 14, gap: 4 },
    footerBrand: { color: p.ink, fontSize: f(14), fontWeight: "800" },
    footerText: { color: p.inkSoft, fontSize: f(12), lineHeight: f(17), fontWeight: "500", textAlign: "center" },
    sheetOptions: { gap: 9, paddingBottom: 5 },
    sheetOption: { minHeight: 64, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingHorizontal: 14, borderRadius: 18, backgroundColor: theme.colors.surfaceMuted, borderWidth: 1, borderColor: theme.colors.border },
    sheetSelected: { backgroundColor: theme.colors.accentSoft, borderColor: theme.colors.primary },
    sheetOptionCopy: { flex: 1, minWidth: 0 },
    sheetOptionLabel: { color: theme.colors.text, fontSize: f(15), fontWeight: "800" },
    sheetOptionDetail: { marginTop: 2, color: theme.colors.muted, fontSize: f(13), fontWeight: "500" },
    disabled: { opacity: 0.42 },
  });
};

export type SettingsStyles = ReturnType<typeof makeSettingsStyles>;
