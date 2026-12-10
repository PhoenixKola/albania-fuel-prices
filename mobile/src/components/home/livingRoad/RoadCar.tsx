import React, { useEffect, useMemo, useRef } from "react";
import { Animated, Easing, Image, StyleSheet, View } from "react-native";
import Svg, { Defs, Ellipse, Path, RadialGradient, Stop } from "react-native-svg";

import { geometricFraction, sampleRoad, type Road } from "../../../utils/roadPath";
import { CAR_ANCHOR, CAR_ART, CAR_ASPECT, type SceneTheme } from "./scenes";

const AnimatedPath = Animated.createAnimatedComponent(Path);
const SAMPLES = 96;
const FLIP_AT = 0.28;
const MIN_CAR_PX = 16;

type Props = {
  road: Road;
  carBase: number;
  /** Rendered size of the artwork the road is authored on. */
  width: number;
  height: number;
  progress: number;
  theme: SceneTheme;
  reduceMotion: boolean;
  /** Draws the whole route once (opening beat), then leaves only the travelled part. */
  trace?: boolean;
  trailColor: string;
};

/** Precomputed poses so the native transform is a plain interpolation of one progress value. */
function usePoseTable(road: Road, carBase: number, width: number, height: number) {
  return useMemo(() => {
    const input: number[] = [];
    const tx: number[] = [];
    const ty: number[] = [];
    const scale: number[] = [];
    const facing: number[] = [];
    const dash: number[] = [];
    const bw = carBase * width;
    const bh = bw * CAR_ASPECT;
    let length = 0;
    let last: { x: number; y: number } | null = null;
    const path: string[] = [];
    for (let i = 0; i <= 120; i += 1) {
      const pose = sampleRoad(road, i / 120);
      if (last) length += Math.hypot(pose.x - last.x, pose.y - last.y);
      last = pose;
      path.push(`${i === 0 ? "M" : "L"}${pose.x.toFixed(1)} ${pose.y.toFixed(1)}`);
    }
    for (let i = 0; i <= SAMPLES; i += 1) {
      const p = i / SAMPLES;
      const pose = sampleRoad(road, p);
      // Far down the valley the car keeps a legible minimum size instead of vanishing.
      const s = Math.max(pose.w / carBase, MIN_CAR_PX / Math.max(1, bw));
      const x = (pose.x / road.width) * width;
      const y = (pose.y / road.height) * height;
      // Scale about the wheels' contact point, not the box centre.
      tx.push(x + s * (0.5 - CAR_ANCHOR.x) * bw - bw / 2);
      ty.push(y + s * (0.5 - CAR_ANCHOR.y) * bh - bh / 2);
      scale.push(s);
      facing.push(pose.dx > FLIP_AT ? -1 : 1);
      dash.push(length * (1 - geometricFraction(road, p)));
      input.push(p);
    }
    return { input, tx, ty, scale, facing, dash, bw, bh, length, d: path.join(" ") };
  }, [road, carBase, width, height]);
}

export default function RoadCar({ road, carBase, width, height, progress, theme, reduceMotion, trace = false, trailColor }: Props) {
  const table = usePoseTable(road, carBase, width, height);
  const value = useRef(new Animated.Value(progress)).current;
  const ahead = useRef(new Animated.Value(trace && !reduceMotion ? 0 : 1)).current;

  useEffect(() => {
    value.stopAnimation();
    if (reduceMotion) {
      value.setValue(progress);
      return;
    }
    // Critically damped: the car arrives without overshooting the junction.
    Animated.spring(value, {
      toValue: progress,
      stiffness: 26,
      damping: 2 * Math.sqrt(26),
      mass: 1,
      restDisplacementThreshold: 0.0005,
      restSpeedThreshold: 0.001,
      useNativeDriver: false,
    }).start();
  }, [progress, reduceMotion, value]);

  useEffect(() => {
    if (!trace || reduceMotion) {
      ahead.setValue(1);
      return;
    }
    ahead.setValue(0);
    Animated.timing(ahead, { toValue: 1, duration: 1500, delay: 250, easing: Easing.bezier(0.45, 0, 0.2, 1), useNativeDriver: false }).start();
  }, [ahead, reduceMotion, trace]);

  const range = (output: number[]) => value.interpolate({ inputRange: table.input, outputRange: output, extrapolate: "clamp" });
  const unit = road.width / Math.max(1, width);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Svg width={width} height={height} viewBox={`0 0 ${road.width} ${road.height}`} preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
        {trace && !reduceMotion ? (
          <AnimatedPath
            d={table.d}
            fill="none"
            stroke={trailColor}
            strokeWidth={2 * unit}
            strokeLinecap="round"
            strokeDasharray={[table.length, table.length]}
            strokeDashoffset={ahead.interpolate({ inputRange: [0, 1], outputRange: [table.length, 0] })}
            opacity={ahead.interpolate({ inputRange: [0, 0.85, 1], outputRange: [0.9, 0.9, 0] }) as unknown as number}
          />
        ) : null}
        <AnimatedPath
          d={table.d}
          fill="none"
          stroke={trailColor}
          strokeWidth={3 * unit}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity={0.88}
          strokeDasharray={[table.length, table.length]}
          strokeDashoffset={range(table.dash)}
        />
      </Svg>
      <Animated.View
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: table.bw,
          height: table.bh,
          transform: [
            { translateX: range(table.tx) },
            { translateY: range(table.ty) },
            { scale: range(table.scale) },
            { scaleX: range(table.facing) },
          ],
        }}
      >
        <Svg width={table.bw} height={table.bh} style={StyleSheet.absoluteFill}>
          <Defs>
            <RadialGradient id="contact" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0" stopColor="#000" stopOpacity={theme === "dusk" ? 0.62 : 0.5} />
              <Stop offset="1" stopColor="#000" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={table.bw * 0.48} cy={table.bh * 0.86} rx={table.bw * 0.5} ry={table.bh * 0.17} fill="url(#contact)" />
        </Svg>
        <Image source={CAR_ART[theme]} style={{ position: "absolute", left: 0, top: 0, width: table.bw, height: table.bh }} resizeMode="contain" fadeDuration={0} />
      </Animated.View>
    </View>
  );
}
