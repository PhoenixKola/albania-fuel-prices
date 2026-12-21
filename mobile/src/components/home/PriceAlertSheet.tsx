import React, { useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";

import type { Theme } from "../../theme/theme";
import type { TDict } from "../../i18n";
import type { PriceAlertRule } from "../../hooks/usePriceAlerts";
import BottomSheet from "../ui/BottomSheet";
import AnimatedPressable from "../ui/AnimatedPressable";
import { hapticSelect, hapticSuccess } from "../../utils/haptics";

type Direction = "below" | "above";

type Props = {
  theme: Theme;
  t: TDict;
  open: boolean;
  subtitle: string;
  currentEur: number | null;
  rule: PriceAlertRule | null;
  note?: string | null;
  onSave: (direction: Direction, targetEur: number) => boolean | Promise<boolean>;
  onRemove: () => void;
  onClose: () => void;
};

export default function PriceAlertSheet({ theme, t, open, subtitle, currentEur, rule, note, onSave, onRemove, onClose }: Props) {
  const s = useMemo(() => makeStyles(theme), [theme]);
  const [direction, setDirection] = useState<Direction>("below");
  const [target, setTarget] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDirection(rule?.direction ?? "below");
    setTarget((rule?.targetEur ?? currentEur ?? 0).toFixed(3));
    setInvalid(false);
    setSaving(false);
  }, [open, rule, currentEur]);

  const save = async () => {
    const value = Number(target.replace(",", "."));
    if (!Number.isFinite(value) || value <= 0) {
      setInvalid(true);
      return;
    }
    if (saving) return;
    setSaving(true);
    const saved = await onSave(direction, value);
    if (saved) hapticSuccess();
    else setSaving(false);
  };

  const footer = (
    <View style={s.actions}>
      {rule ? (
        <AnimatedPressable onPress={onRemove} style={s.actionItem} contentStyle={s.ghost} reduceMotion={theme.motion.reduced} accessibilityLabel={t.remove}>
          <Text style={s.ghostText}>{t.remove}</Text>
        </AnimatedPressable>
      ) : null}
      <AnimatedPressable onPress={save} disabled={saving} style={s.actionItem} contentStyle={[s.primary, saving ? s.disabled : null]} reduceMotion={theme.motion.reduced} accessibilityLabel={t.saveAlert}>
        <Ionicons name="notifications" size={17} color={onPrimary(theme)} />
        <Text style={s.primaryText}>{t.saveAlert}</Text>
      </AnimatedPressable>
    </View>
  );

  return (
    <BottomSheet theme={theme} open={open} title={t.priceAlert} closeLabel={t.close} onClose={onClose} footer={footer} avoidKeyboard>
      <View style={s.body}>
        <Text style={s.subtitle}>{subtitle}</Text>

        <View style={s.segment} accessibilityRole="tablist">
          {(["below", "above"] as const).map((d) => {
            const active = d === direction;
            return (
              <AnimatedPressable
                key={d}
                onPress={() => {
                  hapticSelect();
                  setDirection(d);
                }}
                haptic={false}
                style={s.segmentItem}
                contentStyle={[s.segmentButton, active ? s.segmentActive : null]}
                reduceMotion={theme.motion.reduced}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={d === "below" ? t.alertBelow : t.alertAbove}
              >
                <Ionicons name={d === "below" ? "arrow-down" : "arrow-up"} size={15} color={active ? onPrimary(theme) : theme.colors.muted} />
                <Text style={[s.segmentText, active ? s.segmentTextActive : null]}>{d === "below" ? t.alertBelow : t.alertAbove}</Text>
              </AnimatedPressable>
            );
          })}
        </View>

        <Text style={s.rule}>{direction === "below" ? t.alertRuleBelow : t.alertRuleAbove}</Text>

        <View>
          <Text style={s.inputLabel} nativeID="alertTargetLabel">{t.alertTargetLabel}</Text>
          <View style={[s.inputWrap, invalid ? s.inputInvalid : null]}>
            <Text style={s.currencyMark}>€</Text>
            <TextInput
              value={target}
              onChangeText={(v) => {
                setTarget(v);
                if (invalid) setInvalid(false);
              }}
              keyboardType="decimal-pad"
              returnKeyType="done"
              onSubmitEditing={save}
              selectTextOnFocus
              style={s.input}
              accessibilityLabel={t.alertTargetLabel}
              accessibilityLabelledBy="alertTargetLabel"
            />
            <Text style={s.unit}>/L</Text>
          </View>
          <Text style={[s.helper, invalid ? s.helperInvalid : null]}>
            {invalid ? t.alertInvalid : currentEur != null ? t.alertNow(`€${currentEur.toFixed(3)}/L`) : ""}
          </Text>
          {note ? <Text style={s.helper}>{note}</Text> : null}
        </View>
      </View>
    </BottomSheet>
  );
}

const onPrimary = (theme: Theme) => theme.colors.primaryText;

const makeStyles = (theme: Theme) =>
  StyleSheet.create({
    body: { gap: theme.m.s(14), paddingBottom: theme.m.s(8) },
    subtitle: { color: theme.colors.muted, fontSize: theme.m.f(13), fontWeight: "700", marginTop: -8 },
    segment: {
      flexDirection: "row",
      gap: 6,
      padding: 4,
      borderRadius: 16,
      backgroundColor: theme.colors.pillBg,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    segmentItem: { flex: 1 },
    segmentButton: { minHeight: 48, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", paddingHorizontal: 8, paddingVertical: 6, borderRadius: 12 },
    segmentActive: { backgroundColor: theme.colors.primary },
    segmentText: { flexShrink: 1, color: theme.colors.muted, fontSize: theme.m.f(14), fontWeight: "800", textAlign: "center" },
    segmentTextActive: { color: onPrimary(theme) },
    rule: { color: theme.colors.text, fontSize: theme.m.f(15), fontWeight: "700" },
    inputLabel: { color: theme.colors.muted, fontSize: theme.m.f(12), fontWeight: "800", marginBottom: 6 },
    inputWrap: {
      minHeight: 56,
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 16,
      borderRadius: 16,
      backgroundColor: theme.colors.tile,
      borderWidth: 1.5,
      borderColor: theme.colors.border,
    },
    inputInvalid: { borderColor: theme.colors.danger },
    currencyMark: { color: theme.colors.muted, fontSize: theme.m.f(20), fontWeight: "800" },
    input: { flex: 1, color: theme.colors.text, fontSize: theme.m.f(24), fontWeight: "900", fontVariant: ["tabular-nums"], paddingVertical: 8 },
    unit: { color: theme.colors.muted, fontSize: theme.m.f(15), fontWeight: "800" },
    helper: { minHeight: 18, marginTop: 6, color: theme.colors.muted, fontSize: theme.m.f(12), fontWeight: "700" },
    helperInvalid: { color: theme.colors.danger },
    actions: { flexDirection: theme.m.isLargeText ? "column-reverse" : "row", gap: 10 },
    actionItem: theme.m.isLargeText ? {} : { flex: 1 },
    ghost: {
      minHeight: 50,
      paddingHorizontal: 12,
      paddingVertical: 8,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 16,
      backgroundColor: theme.colors.pillBg,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    ghostText: { color: theme.colors.text, fontSize: theme.m.f(14), fontWeight: "800" },
    primary: { minHeight: 50, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, backgroundColor: theme.colors.primary },
    primaryText: { flexShrink: 1, color: onPrimary(theme), fontSize: theme.m.f(14), fontWeight: "900", textAlign: "center" },
    disabled: { opacity: 0.58 },
  });
