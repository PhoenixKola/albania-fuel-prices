import React, { useMemo, useRef, useState } from "react";
import { PanResponder, StyleSheet, View, type GestureResponderEvent } from "react-native";

type Props = {
  value: number;
  min: number;
  max: number;
  step: number;
  label: string;
  valueText: string;
  trackColor: string;
  fillColor: string;
  thumbColor: string;
  onChange: (value: number) => void;
};

/** A plain JS slider: the app ships OTA updates, so no new native module may be introduced. */
export default function TripSlider({ value, min, max, step, label, valueText, trackColor, fillColor, thumbColor, onChange }: Props) {
  const [width, setWidth] = useState(0);
  const latest = useRef({ width, min, max, step, onChange, startX: 0 });
  latest.current = { ...latest.current, width, min, max, step, onChange };

  const snap = (raw: number) => {
    const { min: lo, max: hi, step: st } = latest.current;
    const stepped = Math.round((raw - lo) / st) * st + lo;
    return Math.min(hi, Math.max(lo, Math.round(stepped * 1000) / 1000));
  };

  const fromX = (x: number) => {
    const { width: w, min: lo, max: hi } = latest.current;
    const travel = w - 28;
    if (travel <= 0) return lo;
    return snap(lo + (Math.min(travel, Math.max(0, x - 14)) / travel) * (hi - lo));
  };

  const responder = useMemo(
    () =>
      PanResponder.create({
        // Only a horizontal drag claims the touch, so scrolling the page across the slider leaves it alone.
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_event, gesture) => Math.abs(gesture.dx) > 6 && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.2,
        onMoveShouldSetPanResponderCapture: (_event, gesture) => Math.abs(gesture.dx) > 6 && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.2,
        // Keep the drag once it starts, even if the finger drifts vertically.
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (event: GestureResponderEvent, gesture) => {
          latest.current.startX = event.nativeEvent.locationX - gesture.dx;
          latest.current.onChange(fromX(event.nativeEvent.locationX));
        },
        onPanResponderMove: (_event, gesture) => {
          latest.current.onChange(fromX(latest.current.startX + gesture.dx));
        },
      }),
    // fromX reads everything through the ref, so the responder never needs rebuilding.
    [],
  );

  const shown = Math.min(max, Math.max(min, value));
  const ratio = max > min ? (shown - min) / (max - min) : 0;
  const nudge = (direction: 1 | -1) => onChange(snap(shown + direction * step * (max - min > 200 ? 5 : 1)));

  return (
    <View
      style={styles.hit}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min, max, now: shown, text: valueText }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(event) => nudge(event.nativeEvent.actionName === "increment" ? 1 : -1)}
      {...responder.panHandlers}
    >
      <View pointerEvents="none" style={[styles.track, { backgroundColor: trackColor }]}>
        <View style={[styles.fill, { width: ratio * Math.max(0, width - 28) + 14, backgroundColor: fillColor }]} />
      </View>
      <View
        pointerEvents="none"
        style={[styles.thumb, { left: ratio * Math.max(0, width - 28), borderColor: fillColor, backgroundColor: thumbColor }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  hit: { height: 44, justifyContent: "center" },
  track: { height: 6, borderRadius: 3, overflow: "hidden" },
  fill: { height: 6, borderRadius: 3 },
  thumb: { position: "absolute", top: 8, width: 28, height: 28, borderRadius: 14, borderWidth: 3 },
});
