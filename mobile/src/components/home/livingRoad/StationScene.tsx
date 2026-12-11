import React, { useEffect, useRef } from "react";
import { Animated, Image, Pressable, StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import Svg, { ClipPath, Defs, Image as SvgImage, Polygon } from "react-native-svg";

import type { Theme } from "../../../theme/theme";
import type { FuelType } from "../../../types/fuel";
import RoadCar from "./RoadCar";
import { STATION_SCENE, type SceneTheme } from "./scenes";

const PUMP_CODE: Record<FuelType, string> = { gasoline95: "95", diesel: "D", lpg: "LPG" };

type Layout = { bandWidth: number; signWidth: number; compact: boolean };

/** Plate geometry: scaled so the painted sign frame is exactly as wide as the native board below it. */
export function stationGeometry({ bandWidth, signWidth, compact }: Layout) {
  const k = signWidth / STATION_SCENE.sign.w;
  const plateW = STATION_SCENE.width * k;
  const plateH = STATION_SCENE.height * k;
  const signLeft = (bandWidth - signWidth) / 2;
  // Short phones crop more sky so the prices stay above the banner and tab bar.
  const cropTop = compact ? 690 : 560;
  return {
    k,
    plateW,
    plateH,
    left: signLeft - STATION_SCENE.sign.x * k,
    top: -cropTop * k,
    bandHeight: (STATION_SCENE.sign.y - cropTop) * k,
    frame: Math.max(6, Math.round(STATION_SCENE.signFrame * k)),
  };
}

type Props = {
  theme: Theme;
  sceneTheme: SceneTheme;
  bandWidth: number;
  signWidth: number;
  compact: boolean;
  fuelType: FuelType;
  carProgress: number;
  opening: boolean;
  planLabel: string;
  planA11y: string;
  onPlan: () => void;
};

/** The roadside station: painted plate, live pump display and the car that leaves for the journey. */
export default function StationScene(props: Props) {
  const g = stationGeometry(props);
  const reduce = props.theme.motion.reduced;
  const art = STATION_SCENE.art[props.sceneTheme];
  const pump = STATION_SCENE.pump;

  const reveal = useRef(new Animated.Value(props.opening && !reduce ? 0 : 1)).current;
  useEffect(() => {
    if (!props.opening || reduce) return;
    Animated.timing(reveal, { toValue: 1, duration: 520, useNativeDriver: true }).start();
  }, [props.opening, reduce, reveal]);

  const occluder = STATION_SCENE.occluder.map(([x, y]) => `${x},${y}`).join(" ");

  return (
    <Animated.View style={[styles.band, { height: g.bandHeight, opacity: reveal }]}>
      <View style={{ position: "absolute", left: g.left, top: g.top, width: g.plateW, height: g.plateH }}>
        <Image source={art} style={{ position: "absolute", left: 0, top: 0, width: g.plateW, height: g.plateH }} fadeDuration={0} accessible={false} />
        <RoadCar
          road={STATION_SCENE.road}
          carBase={STATION_SCENE.carBase}
          width={g.plateW}
          height={g.plateH}
          progress={props.carProgress}
          theme={props.sceneTheme}
          reduceMotion={reduce}
          trace={props.opening}
          trailColor={props.sceneTheme === "day" ? "#0E9F7A" : "#5FF2BD"}
        />
        {/* The canopy roof redrawn over the car, so it drives behind the station on the far side. */}
        <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width={g.plateW} height={g.plateH} viewBox={`0 0 ${STATION_SCENE.width} ${STATION_SCENE.height}`}>
          <Defs>
            <ClipPath id="canopy">
              <Polygon points={occluder} />
            </ClipPath>
          </Defs>
          <SvgImage href={art} x={0} y={0} width={STATION_SCENE.width} height={STATION_SCENE.height} clipPath="url(#canopy)" />
        </Svg>
        <View
          pointerEvents="none"
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          style={[styles.pump, {
            left: pump.x * g.k,
            top: pump.y * g.k,
            width: pump.w * g.k,
            height: pump.h * g.k,
          }]}
        >
          <Text style={[styles.pumpText, { fontSize: Math.max(6, pump.h * g.k * 0.62) }]} maxFontSizeMultiplier={1} numberOfLines={1}>
            {PUMP_CODE[props.fuelType]}
          </Text>
        </View>
      </View>

      <Pressable
        onPress={props.onPlan}
        accessibilityRole="button"
        accessibilityLabel={props.planA11y}
        hitSlop={6}
        style={({ pressed }) => [styles.plan, pressed ? styles.planPressed : null]}
      >
        <Ionicons name="navigate" size={14} color="#06201D" />
        <Text style={styles.planText} maxFontSizeMultiplier={1.4} numberOfLines={1}>{props.planLabel}</Text>
        <Ionicons name="arrow-down" size={14} color="#06201D" />
      </Pressable>
    </Animated.View>
  );
}

/** Brushed-steel frame that continues the painted sign around the native board. */
export function SignFrame({ frame, children }: { frame: number; children: React.ReactNode }) {
  return <View style={[styles.steel, { paddingHorizontal: frame, paddingBottom: frame }]}>{children}</View>;
}

const styles = StyleSheet.create({
  band: { overflow: "hidden", backgroundColor: "#0B1526" },
  steel: {
    backgroundColor: "#B4BCBE",
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#7F898C",
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
  },
  pump: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 1,
    backgroundColor: "#061410",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(143,245,207,0.35)",
  },
  pumpText: { color: "#8FF5CF", fontWeight: "800", letterSpacing: 0.3, includeFontPadding: false },
  plan: {
    position: "absolute",
    left: 12,
    top: 12,
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: "#5FF2BD",
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  planPressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  planText: { color: "#06201D", fontSize: 13, fontWeight: "800" },
});
