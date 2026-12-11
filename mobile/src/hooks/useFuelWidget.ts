import { useCallback, useEffect, useState } from "react";
import { NativeModules, Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { FuelType, LatestEurope } from "../types/fuel";
import { widgetSnapshot, parseWidgetSelection, type WidgetSelection } from "../utils/widgetSnapshot";

const KEY = "fuel_widget_selection_v1";
const bridge = Platform.OS === "android" ? NativeModules.KarburantiFuelWidget as
  { writeSnapshot(label: string, price: string, meta: string, epoch: number, sq: boolean): Promise<void> } | undefined : undefined;

export function useFuelWidget(data: LatestEurope | null, lang: "en" | "sq") {
  const [selection, setSelection] = useState<WidgetSelection | null>(null);
  useEffect(() => {
    if (!bridge) return;
    let active = true;
    void AsyncStorage.getItem(KEY).then(raw => { if (active) setSelection(parseWidgetSelection(raw)); }).catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!bridge || !selection || !data) return;
    const item = widgetSnapshot(data, selection, lang);
    void bridge.writeSnapshot(item.label, item.price, item.meta, item.epoch, lang === "sq").catch(() => {});
  }, [data, lang, selection]);

  const select = useCallback(async (country: string, fuel: FuelType) => {
    if (!bridge) return false;
    const next = { country, fuel };
    try {
      await AsyncStorage.setItem(KEY, JSON.stringify(next));
      setSelection(next);
      return true;
    } catch { return false; }
  }, []);
  return { available: !!bridge, select };
}
