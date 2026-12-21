import React, { forwardRef, useMemo, useState } from "react";
import { Image, Linking, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";

import type { Theme } from "../../../theme/theme";
import type { TDict } from "../../../i18n";
import type { FuelType } from "../../../types/fuel";
import type { FxRates } from "../../../utils/currency";
import { FUEL_ORDER } from "../../../hooks/useHomeMarket";
import { fuelLabel } from "../../../utils/fuel";
import { hapticSelect } from "../../../utils/haptics";
import { journeyProgress, sampleRoad } from "../../../utils/roadPath";
import {
  JOURNEY_CONSUMPTION_LIMIT,
  JOURNEY_KM_LIMIT,
  estimateJourney,
  formatTripCost,
  parseTripNumber,
  webTripUrl,
} from "../../../utils/journey";
import { homePalette, type HomePalette } from "../homePalette";
import RoadCar from "./RoadCar";
import TripSlider from "./TripSlider";
import { ROAD_SCENE, type SceneTheme } from "./scenes";

const PRESETS = [25, 50, 100, 300, 1000];

type Props = {
  theme: Theme;
  t: TDict;
  sceneTheme: SceneTheme;
  width: number;
  country: string;
  fuelType: FuelType;
  prices: Record<FuelType, number | null>;
  hasData: boolean;
  regionalBasis: boolean;
  /** The regional notice has lapsed: the price is a dated starting point, not a current one. */
  lastKnown?: boolean;
  dateText: string | null;
  format: (eur: number | null) => string;
  mode: "eur" | "local";
  currency: string;
  fxRates: FxRates | null;
  km: number;
  consumption: number;
  visible: boolean;
  onKm: (km: number) => void;
  onConsumption: (value: number) => void;
  onSelectFuel: (fuel: FuelType) => void;
  onLayout?: () => void;
};

const JourneyCard = forwardRef<View, Props>(function JourneyCard(props, ref) {
  const { theme, t } = props;
  const p = useMemo(() => homePalette(theme), [theme]);
  const s = useMemo(() => makeStyles(theme, p), [theme, p]);

  const price = props.prices[props.fuelType];
  const estimate = estimateJourney(props.km, props.consumption, price);
  const fuelName = fuelLabel(props.fuelType, t);
  const sceneW = props.width - (theme.name === "light" ? 3 : 2);
  const sceneH = (sceneW * ROAD_SCENE.height) / ROAD_SCENE.width;
  const progress = props.visible && estimate.status !== "invalid" ? journeyProgress(props.km) : 0;
  const markers = useMemo(
    () => ROAD_SCENE.markers.map((value) => ({ value, pose: sampleRoad(ROAD_SCENE.road, journeyProgress(value)) })),
    [],
  );

  const litres = estimate.litres == null ? "—" : `${estimate.litres.toFixed(1)} L`;
  const cost = formatTripCost(estimate.costEur, props.mode, props.currency, props.fxRates);
  const kmText = `${Math.round(props.km).toLocaleString()} km`;

  let basis: React.ReactNode;
  if (estimate.status === "invalid") basis = <Text style={[s.basis, s.warn]}>{t.tripInvalid}</Text>;
  else if (estimate.status === "noPrice") basis = <Text style={[s.basis, s.warn]}>{props.hasData ? t.tripNoPrice(fuelName, t.countryName(props.country)) : t.tripNoData}</Text>;
  else {
    basis = (
      <Text style={s.basis}>
        <Text style={s.basisLabel}>{props.lastKnown ? t.tripLastKnown : t.tripBasis} </Text>
        {[fuelName, t.countryName(props.country), `${props.format(price)}/L`, props.dateText].filter(Boolean).join(" · ")}
      </Text>
    );
  }

  return (
    <View ref={ref} style={s.card} accessible={false} onLayout={props.onLayout}>
      <View style={s.head}>
        <Text style={s.kicker}>{t.tripKicker}</Text>
        <Text style={s.title} accessibilityRole="header">{t.tripTitle}</Text>
        <Text style={s.intro}>{props.regionalBasis ? t.regionTripIntro : t.tripIntro}</Text>
      </View>

      <View
        style={{ width: sceneW, height: sceneH, overflow: "hidden" }}
        accessible
        accessibilityLabel={`${t.tripSceneA11y(estimate.status === "invalid" ? "0 km" : kmText)} ${t.tripSchematic}`}
      >
        <Image source={ROAD_SCENE.art[props.sceneTheme]} style={{ position: "absolute", left: 0, top: 0, width: sceneW, height: sceneH }} fadeDuration={0} />
        {markers.map(({ value, pose }) => (
          <View
            key={value}
            pointerEvents="none"
            style={[s.marker, { left: (pose.x / ROAD_SCENE.width) * sceneW, top: (pose.y / ROAD_SCENE.height) * sceneH }]}
          >
            <Text style={s.markerText} maxFontSizeMultiplier={1.2}>{value} km</Text>
            <View style={s.markerStem} />
          </View>
        ))}
        <RoadCar
          road={ROAD_SCENE.road}
          carBase={ROAD_SCENE.carBase}
          width={sceneW}
          height={sceneH}
          progress={progress}
          theme={props.sceneTheme}
          reduceMotion={theme.motion.reduced}
          trailColor={props.sceneTheme === "day" ? "#0E9F7A" : "#5FF2BD"}
        />
        <Text style={s.schematic} maxFontSizeMultiplier={1.3}>{t.tripSchematic}</Text>
      </View>

      <View style={s.body}>
        <NumberField
          s={s}
          p={p}
          label={t.tripDistance}
          unit="km"
          value={props.km}
          max={JOURNEY_KM_LIMIT}
          onCommit={props.onKm}
        />
        <TripSlider
          value={props.km}
          min={5}
          max={1000}
          step={5}
          label={t.tripDistance}
          valueText={kmText}
          trackColor={p.rule}
          fillColor={p.accent}
          thumbColor={p.deck}
          onChange={props.onKm}
        />
        <View style={s.presets} accessibilityLabel={t.tripPresets}>
          {PRESETS.map((km) => {
            const active = Math.round(props.km) === km;
            return (
              <Pressable
                key={km}
                onPress={() => {
                  hapticSelect();
                  props.onKm(km);
                }}
                accessibilityRole="button"
                accessibilityLabel={t.tripPresetA11y(km)}
                accessibilityState={{ selected: active }}
                style={({ pressed }) => [s.preset, active ? s.presetActive : null, pressed ? s.pressed : null]}
              >
                <Text style={[s.presetText, active ? s.presetTextActive : null]}>{km}</Text>
              </Pressable>
            );
          })}
        </View>

        <NumberField
          s={s}
          p={p}
          label={t.tripConsumption}
          unit="L/100 km"
          value={props.consumption}
          max={JOURNEY_CONSUMPTION_LIMIT}
          onCommit={props.onConsumption}
        />
        <TripSlider
          value={props.consumption}
          min={3}
          max={20}
          step={0.1}
          label={t.tripConsumption}
          valueText={`${props.consumption} L/100 km`}
          trackColor={p.rule}
          fillColor={p.accent}
          thumbColor={p.deck}
          onChange={props.onConsumption}
        />

        <View style={s.fuels}>
          {FUEL_ORDER.map((fuel) => {
            const active = fuel === props.fuelType;
            return (
              <Pressable
                key={fuel}
                onPress={() => {
                  hapticSelect();
                  props.onSelectFuel(fuel);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={({ pressed }) => [s.fuel, active ? s.fuelActive : null, pressed ? s.pressed : null]}
              >
                <Text style={[s.fuelText, active ? s.fuelTextActive : null]} numberOfLines={theme.m.isLargeText ? undefined : 1}>
                  {fuelLabel(fuel, t)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={s.readout} accessible accessibilityLiveRegion="polite" accessibilityLabel={`${t.tripLitres}: ${litres}. ${t.tripCost}: ${cost}.`}>
          <View style={s.readoutCell}>
            <Text style={s.readoutLabel}>{t.tripLitres}</Text>
            <Text style={s.readoutValue}>{litres}</Text>
          </View>
          <View style={[s.readoutCell, s.readoutCost]}>
            <Text style={s.readoutLabel}>{t.tripCost}</Text>
            <Text style={[s.readoutValue, s.costValue]}>{cost}</Text>
          </View>
        </View>
        {basis}

        <Pressable
          onPress={() => {
            Linking.openURL(webTripUrl(props.country, props.km, props.consumption, props.fuelType)).catch(() => {});
          }}
          disabled={estimate.status === "invalid"}
          accessibilityRole="link"
          accessibilityLabel={t.tripWebA11y}
          style={({ pressed }) => [s.web, estimate.status === "invalid" ? s.disabled : null, pressed ? s.pressed : null]}
        >
          <Text style={s.webText}>{t.tripWeb}</Text>
          <Ionicons name="open-outline" size={15} color={p.accent} />
        </Pressable>
      </View>
    </View>
  );
});

export default JourneyCard;

function NumberField(props: {
  s: ReturnType<typeof makeStyles>;
  p: HomePalette;
  label: string;
  unit: string;
  value: number;
  max: number;
  onCommit: (value: number) => void;
}) {
  const { s, p } = props;
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? String(Math.round(props.value * 10) / 10);
  const parsed = draft == null ? props.value : parseTripNumber(draft);
  const invalid = parsed == null || parsed <= 0 || parsed > props.max;

  return (
    <View style={s.fieldHead}>
      <Text style={s.fieldLabel}>{props.label}</Text>
      <View style={[s.inputWrap, invalid ? s.inputInvalid : null]}>
        <TextInput
          value={shown}
          onChangeText={(next) => {
            setDraft(next);
            const n = parseTripNumber(next);
            if (n != null) props.onCommit(n);
          }}
          onBlur={() => setDraft(null)}
          keyboardType="decimal-pad"
          inputMode="decimal"
          selectTextOnFocus
          accessibilityLabel={`${props.label} (${props.unit})`}
          accessibilityState={invalid ? { disabled: false } : undefined}
          accessibilityHint={invalid ? `0–${props.max.toLocaleString()} ${props.unit}` : undefined}
          style={s.input}
          placeholderTextColor={p.inkFaint}
          maxLength={7}
        />
        <Text style={s.unit}>{props.unit}</Text>
      </View>
    </View>
  );
}

const makeStyles = (theme: Theme, p: HomePalette) =>
  StyleSheet.create({
    card: {
      overflow: "hidden",
      borderRadius: 24,
      backgroundColor: p.deck,
      borderWidth: theme.name === "light" ? 1.5 : 1,
      borderColor: p.deckBorder,
    },
    head: { paddingHorizontal: 18, paddingTop: 18, paddingBottom: 14, gap: 6 },
    kicker: { color: p.accent, fontSize: theme.m.f(11), fontWeight: "900", letterSpacing: 1.6, textTransform: "uppercase" },
    title: { color: p.ink, fontSize: theme.m.f(24), fontWeight: "800", letterSpacing: -0.6, lineHeight: theme.m.f(28) },
    intro: { color: p.inkSoft, fontSize: theme.m.f(13), lineHeight: theme.m.f(19), fontWeight: "600" },
    marker: { position: "absolute", alignItems: "center", transform: [{ translateX: -24 }, { translateY: -30 }], width: 48 },
    markerText: {
      paddingHorizontal: 5,
      paddingVertical: 2,
      borderRadius: 3,
      overflow: "hidden",
      color: "#F4F7F2",
      backgroundColor: "rgba(8,18,16,0.74)",
      fontSize: 9,
      fontWeight: "800",
    },
    markerStem: { width: 1, height: 7, backgroundColor: "rgba(244,247,242,0.75)" },
    schematic: {
      position: "absolute",
      left: 8,
      bottom: 8,
      paddingHorizontal: 6,
      paddingVertical: 3,
      borderRadius: 3,
      overflow: "hidden",
      color: "rgba(244,247,242,0.9)",
      backgroundColor: "rgba(8,18,16,0.55)",
      fontSize: 10,
      fontWeight: "700",
    },
    body: { paddingHorizontal: 18, paddingTop: 16, paddingBottom: 18, gap: 8 },
    fieldHead: {
      flexDirection: theme.m.isXLText ? "column" : "row",
      alignItems: theme.m.isXLText ? "flex-start" : "center",
      justifyContent: "space-between",
      gap: 10,
      marginTop: 4,
    },
    fieldLabel: { color: p.inkSoft, fontSize: theme.m.f(12), fontWeight: "900", letterSpacing: 1.3, textTransform: "uppercase" },
    inputWrap: {
      minHeight: 44,
      minWidth: 120,
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 12,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: p.chipBorder,
      backgroundColor: p.paper,
    },
    inputInvalid: { borderColor: p.warn },
    input: { minWidth: 56, paddingVertical: 6, color: p.ink, fontSize: theme.m.f(18), fontWeight: "800", textAlign: "right" },
    unit: { color: p.inkFaint, fontSize: theme.m.f(12), fontWeight: "800" },
    presets: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    preset: {
      minWidth: 52,
      minHeight: 40,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 10,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: p.chipBorder,
      backgroundColor: p.chip,
    },
    presetActive: { borderColor: p.accent, backgroundColor: p.accentSoft },
    presetText: { color: p.inkSoft, fontSize: theme.m.f(13), fontWeight: "800" },
    presetTextActive: { color: p.accent },
    fuels: {
      flexDirection: theme.m.isXLText ? "column" : "row",
      marginTop: 10,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: p.chipBorder,
      overflow: "hidden",
    },
    fuel: { flex: theme.m.isXLText ? undefined : 1, minHeight: 46, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
    fuelActive: { backgroundColor: p.accentSoft, borderBottomWidth: 2, borderBottomColor: p.accent },
    fuelText: { color: p.inkSoft, fontSize: theme.m.f(13), fontWeight: "800" },
    fuelTextActive: { color: p.ink },
    readout: {
      flexDirection: theme.m.isLargeText ? "column" : "row",
      marginTop: 12,
      paddingVertical: 12,
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderColor: p.rule,
      gap: 12,
    },
    readoutCell: { flex: theme.m.isLargeText ? undefined : 1, gap: 4 },
    readoutCost: theme.m.isLargeText ? {} : { paddingLeft: 12, borderLeftWidth: 1, borderLeftColor: p.rule },
    readoutLabel: { color: p.inkFaint, fontSize: theme.m.f(11), fontWeight: "900", letterSpacing: 1.1, textTransform: "uppercase" },
    readoutValue: { color: p.ink, fontSize: theme.m.f(26), fontWeight: "800", letterSpacing: -0.6, fontVariant: ["tabular-nums"] },
    costValue: { color: p.accent },
    basis: { color: p.inkSoft, fontSize: theme.m.f(12), lineHeight: theme.m.f(18), fontWeight: "600", marginTop: 4 },
    basisLabel: { color: p.ink, fontWeight: "800" },
    warn: { color: p.warn },
    web: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 },
    webText: { flexShrink: 1, color: p.accent, fontSize: theme.m.f(13), fontWeight: "800", textDecorationLine: "underline" },
    disabled: { opacity: 0.45 },
    pressed: { opacity: 0.72 },
  });
