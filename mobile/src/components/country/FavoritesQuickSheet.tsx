import React, { useMemo } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Theme } from "../../theme/theme";
import type { TDict } from "../../i18n";
import { getFlagForCountry } from "../../utils/countryFlag";

type Props = {
  theme: Theme;
  t: TDict;
  open: boolean;
  currentCountry: string;
  favorites: string[];
  onSelect: (c: string) => void;
  onOpenFull: () => void;
  onClose: () => void;
};

export default function FavoritesQuickSheet({
  theme,
  t,
  open,
  currentCountry,
  favorites,
  onSelect,
  onOpenFull,
  onClose,
}: Props) {
  const s = useMemo(() => makeStyles(theme), [theme]);
  const insets = useSafeAreaInsets();

  // Favorites excluding the current country (current always shown separately at top)
  const favList = useMemo(
    () => favorites.filter((c) => c !== currentCountry),
    [favorites, currentCountry]
  );

  function Row({ country, isCurrent }: { country: string; isCurrent?: boolean }) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isCurrent ? `${t.countryName(country)}, ${t.selected}` : t.countryName(country)}
        accessibilityState={{ selected: !!isCurrent }}
        style={[s.row, isCurrent ? s.rowActive : null]}
        onPress={() => {
          onSelect(country);
          onClose();
        }}
      >
        <Text style={s.rowFlag} accessibilityElementsHidden importantForAccessibility="no">{getFlagForCountry(country) || "•"}</Text>
        <Text style={s.rowName} numberOfLines={theme.m.isLargeText ? undefined : 1}>{t.countryName(country)}</Text>
        {isCurrent ? (
          <View style={s.currentBadge}>
            <Text style={s.currentBadgeText}>{t.selected}</Text>
          </View>
        ) : null}
      </Pressable>
    );
  }

  return (
    <Modal visible={open} transparent animationType={theme.motion.reduced ? "none" : "slide"} statusBarTranslucent onRequestClose={onClose}>
      <Pressable style={s.overlay} onPress={onClose} accessibilityLabel={t.close}>
        <Pressable style={[s.sheet, { paddingBottom: theme.m.s(20) + insets.bottom }]} onPress={() => {}} accessibilityViewIsModal>
          <View style={s.handle} />

          <View style={s.headerRow}>
            <Text style={s.title} accessibilityRole="header">{t.quickSwitch}</Text>
            <Pressable onPress={onClose} style={s.closeBtn} accessibilityRole="button" accessibilityLabel={t.close}>
              <Text style={s.closeText}>{t.close}</Text>
            </Pressable>
          </View>

          <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
            <Text style={s.sectionLabel}>{t.current}</Text>
            <View style={s.list}>
              <Row country={currentCountry} isCurrent />
            </View>

            {favList.length > 0 ? (
              <>
                <Text style={s.sectionLabel}>{t.favorites}</Text>
                <View style={s.list}>
                  {favList.map((c, i) => (
                    <View key={c}>
                      {i > 0 ? <View style={s.divider} /> : null}
                      <Row country={c} />
                    </View>
                  ))}
                </View>
              </>
            ) : (
              <Text style={s.emptyHint}>{t.quickSwitchEmpty}</Text>
            )}
          </ScrollView>

          <Pressable style={s.searchBtn} onPress={onOpenFull} accessibilityRole="button" accessibilityLabel={t.searchAllCountries}>
            <Ionicons name="search" size={16} color={theme.colors.muted} />
            <Text style={s.searchBtnText}>{t.searchAllCountries}</Text>
            <Ionicons name="chevron-forward" size={15} color={theme.colors.muted} />
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const makeStyles = (theme: Theme) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: theme.colors.overlay,
      justifyContent: "flex-end",
    },
    sheet: {
      backgroundColor: theme.colors.bg,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      padding: theme.m.s(16),
      borderTopWidth: 1,
      borderColor: theme.colors.border,
      maxHeight: "70%",
    },
    handle: {
      width: 36,
      height: 4,
      borderRadius: 2,
      backgroundColor: theme.colors.border,
      alignSelf: "center",
      marginBottom: theme.m.s(14),
    },
    headerRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
      marginBottom: theme.m.s(16),
    },
    title: {
      flex: 1,
      fontSize: theme.m.f(16),
      fontWeight: "800",
      color: theme.colors.text,
    },
    closeBtn: {
      minHeight: 48,
      justifyContent: "center",
      paddingVertical: theme.m.s(6),
      paddingHorizontal: theme.m.s(12),
      borderRadius: 12,
      backgroundColor: theme.colors.pillBg,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    closeText: {
      fontSize: theme.m.f(13),
      fontWeight: "800",
      color: theme.colors.text,
    },
    sectionLabel: {
      fontSize: theme.m.f(11),
      fontWeight: "700",
      color: theme.colors.muted,
      textTransform: "uppercase",
      letterSpacing: 0.8,
      marginBottom: theme.m.s(6),
      marginTop: theme.m.s(4),
    },
    list: {
      borderRadius: 14,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.card,
      overflow: "hidden",
      marginBottom: theme.m.s(12),
    },
    divider: {
      height: 1,
      backgroundColor: theme.colors.border,
      marginHorizontal: theme.m.s(12),
    },
    row: {
      minHeight: 52,
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: theme.m.s(13),
      paddingHorizontal: theme.m.s(14),
      gap: theme.m.s(12),
    },
    rowActive: {
      backgroundColor: theme.colors.tile,
    },
    rowFlag: {
      fontSize: theme.m.f(22),
    },
    rowName: {
      flex: 1,
      fontSize: theme.m.f(15),
      fontWeight: "700",
      color: theme.colors.text,
    },
    currentBadge: {
      paddingVertical: theme.m.s(3),
      paddingHorizontal: theme.m.s(10),
      borderRadius: 999,
      backgroundColor: theme.colors.pillBg,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    currentBadgeText: {
      fontSize: theme.m.f(11),
      fontWeight: "800",
      color: theme.colors.muted,
    },
    emptyHint: {
      fontSize: theme.m.f(13),
      color: theme.colors.muted,
      textAlign: "center",
      paddingVertical: theme.m.s(20),
      paddingHorizontal: theme.m.s(8),
    },
    searchBtn: {
      minHeight: 52,
      flexDirection: "row",
      alignItems: "center",
      gap: theme.m.s(8),
      paddingVertical: theme.m.s(13),
      paddingHorizontal: theme.m.s(14),
      borderRadius: 14,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.card,
      marginTop: theme.m.s(4),
    },
    searchBtnText: {
      flex: 1,
      fontSize: theme.m.f(14),
      fontWeight: "600",
      color: theme.colors.muted,
    },
  });
