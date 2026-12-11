import React, { useMemo } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";

import type { Theme } from "../../theme/theme";
import type { TDict } from "../../i18n";
import type { MarketOfficialView } from "../../utils/official";
import { officialText } from "../../utils/officialText";
import { homePalette, type HomePalette } from "./homePalette";

export default function OfficialModule({ theme, t, view }: { theme: Theme; t: TDict; view: MarketOfficialView }) {
  const p = useMemo(() => homePalette(theme), [theme]);
  const s = useMemo(() => makeStyles(theme, p), [theme, p]);
  const text = officialText(view, t);
  if (!text) return null;

  return (
    <View style={[s.section, { borderLeftColor: text.historical ? p.warn : p.accent }]}>
      <View accessible accessibilityLabel={[text.title, text.statusLine, ...text.figures.map((f) => `${f.label} ${f.value}`), text.body, text.fill].filter(Boolean).join(". ")}>
        <Text style={s.kicker} accessibilityRole="header">{text.title}</Text>
        <Text style={[s.status, { color: text.historical ? p.warn : p.inkSoft }]}>{text.statusLine}</Text>
        {text.figures.length ? (
          <View style={s.figures}>
            {text.figures.map((f) => (
              <View key={f.label}>
                <Text style={s.figureLabel}>{f.label}</Text>
                <Text style={s.figureValue}>{f.value}</Text>
              </View>
            ))}
          </View>
        ) : null}
        <Text style={s.body}>{text.body}</Text>
        {text.fill ? <Text style={s.body}>{text.fill}</Text> : null}
      </View>
      <Pressable onPress={() => Linking.openURL(text.sourceUrl).catch(() => {})} accessibilityRole="link" hitSlop={8} style={s.link}>
        <Text style={[s.linkText, { color: p.accent }]}>{text.sourceLabel} ↗</Text>
      </Pressable>
    </View>
  );
}

const makeStyles = (theme: Theme, p: HomePalette) =>
  StyleSheet.create({
    section: {
      borderRadius: 22,
      backgroundColor: p.deck,
      borderWidth: 1,
      borderLeftWidth: 4,
      borderColor: p.chipBorder,
      paddingHorizontal: 16,
      paddingVertical: 14,
      gap: 6,
    },
    kicker: { color: p.inkSoft, fontSize: theme.m.f(11), fontWeight: "900", letterSpacing: 1.4, textTransform: "uppercase" },
    status: { fontSize: theme.m.f(12), fontWeight: "800", marginTop: 4 },
    figures: { flexDirection: "row", flexWrap: "wrap", columnGap: 28, rowGap: 6, marginVertical: 6 },
    figureLabel: { color: p.inkFaint, fontSize: theme.m.f(12), fontWeight: "700" },
    figureValue: { color: p.ink, fontSize: theme.m.f(20), fontWeight: "900", fontVariant: ["tabular-nums"] },
    body: { color: p.inkSoft, fontSize: theme.m.f(13), fontWeight: "600", lineHeight: theme.m.f(19), marginTop: 4 },
    link: { alignSelf: "flex-start", paddingVertical: 6 },
    linkText: { fontSize: theme.m.f(13), fontWeight: "800" },
  });
