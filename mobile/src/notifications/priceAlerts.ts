import { checkStationAlerts, readStationAlerts, stationAlertsEnabled } from "./stationAlerts";
import { deliverPriceAlerts, type PriceAlertRule } from "./evaluateAlerts";
export { evaluatePriceAlerts, type PriceAlertRule } from "./evaluateAlerts";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as BackgroundTask from "expo-background-task";
import * as Notifications from "expo-notifications";
import * as TaskManager from "expo-task-manager";
import { Platform } from "react-native";

import { DATA_URL } from "../constants/urls";
import { STORAGE_FUEL_CACHE_KEY, STORAGE_LANG_KEY, STORAGE_PRICE_ALERTS_KEY } from "../constants/storage";
import { i18n, resolveLang, type Lang, type TDict } from "../i18n";
import type { FuelType, LatestEurope } from "../types/fuel";
import { fuelLabel } from "../utils/fuel";
import { acceptFuelRefresh, readFuelCache } from "../utils/fuelCache";
import { validFuelPayload } from "../utils/validateFuel";
import { formatShortDate } from "../hooks/useHomeMarket";


export const PRICE_ALERT_TASK = "karburanti-price-alert-check-v2";
const PREVIOUS_PRICE_ALERT_TASK = "karburanti-price-alert-check-v1";
const ALERT_CHANNEL_ID = "fuel-price-alerts";
const BACKGROUND_INTERVAL_MINUTES = 60;
let pending: Promise<unknown> = Promise.resolve();
function serialize<T>(task: () => Promise<T>) {
  const result = pending.then(task, task);
  pending = result.catch(() => {});
  return result;
}

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export function parsePriceAlertRules(raw: string | null): PriceAlertRule[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((x): PriceAlertRule => {
        const fuelType: FuelType =
          x?.fuelType === "gasoline95" || x?.fuelType === "lpg" || x?.fuelType === "diesel" ? x.fuelType : "diesel";
        return {
          id: String(x?.id ?? ""),
          country: String(x?.country ?? ""),
          fuelType,
          direction: x?.direction === "above" ? "above" : "below",
          targetEur: Number(x?.targetEur),
          createdAtUtc: String(x?.createdAtUtc ?? ""),
          lastTriggeredKey: typeof x?.lastTriggeredKey === "string" ? x.lastTriggeredKey : undefined,
        };
      })
      .filter((x) => x.id && x.country && Number.isFinite(x.targetEur) && x.targetEur > 0);
  } catch {
    return [];
  }
}


export async function preparePriceAlertNotificationsAsync() {
  if (Platform.OS === "android") {
    const t = i18n[resolveLang(await AsyncStorage.getItem(STORAGE_LANG_KEY).catch(() => null))];
    await Notifications.setNotificationChannelAsync(ALERT_CHANNEL_ID, {
      name: t.alertChannelName,
      description: t.alertChannelDescription,
      importance: Notifications.AndroidImportance.HIGH,
      sound: "default",
      vibrationPattern: [0, 180, 100, 180],
      showBadge: false,
    });
  }
}

export async function requestPriceAlertPermissionAsync() {
  try {
    await preparePriceAlertNotificationsAsync();
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    return (await Notifications.requestPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

export async function presentPriceAlertNotificationAsync(title: string, body: string, data?: Record<string, string>) {
  try {
    await preparePriceAlertNotificationsAsync();
    await Notifications.scheduleNotificationAsync({
      content: { title, body, data, sound: "default" },
      trigger: Platform.OS === "android" ? { channelId: ALERT_CHANNEL_ID } : null,
    });
    return true;
  } catch {
    return false;
  }
}

export const readPriceAlertRules = () => AsyncStorage.getItem(STORAGE_PRICE_ALERTS_KEY).then(parsePriceAlertRules);
const writePriceAlertRules = (rules: PriceAlertRule[]) => AsyncStorage.setItem(STORAGE_PRICE_ALERTS_KEY, JSON.stringify(rules));

export function changePriceAlertRule(id: string, rule: PriceAlertRule | null) {
  return serialize(async () => {
    const remaining = (await readPriceAlertRules()).filter(item => item.id !== id);
    const next = rule ? [rule, ...remaining] : remaining;
    if (next.length > 30) throw new Error("Alert limit");
    await writePriceAlertRules(next);
    return next;
  });
}

export function checkPriceAlertsAsync(data: LatestEurope, t: TDict) {
  return serialize(async () => {
    const rules = await readPriceAlertRules();
    if (!rules.length || !(await Notifications.getPermissionsAsync()).granted) return { next: rules, triggered: [] };
    if (!validFuelPayload(data)) return { next: rules, triggered: [] };
    const cached = readFuelCache(await AsyncStorage.getItem(STORAGE_FUEL_CACHE_KEY).catch(() => null));
    const publication = acceptFuelRefresh(data, cached?.data ?? null, null);
    if (!publication) return { next: rules, triggered: [] };
    return deliverPriceAlerts(publication.current, rules, rule => presentPriceAlertNotificationAsync(
      t.alertFiredTitle,
      notificationBody(rule, publication.current, t),
      { type: "price-alert", country: rule.country, fuelType: rule.fuelType }
    ), writePriceAlertRules);
  });
}

function notificationBody(rule: PriceAlertRule, data: LatestEurope, t: TDict) {
  const body = t.alertFiredBody(fuelLabel(rule.fuelType, t), t.countryName(rule.country), rule.direction, `€${rule.targetEur.toFixed(3)}`);
  const market = data.countries.find(row => row.country === rule.country);
  if (!market?.regional_notice) return body;
  const label = market.regional_notice.tier === "reported-ceiling" ? t.regionReported : t.regionNotice;
  return `${body}\n${label} · ${formatShortDate(market.source_as_of, t)}`;
}

export function syncPriceAlertBackgroundTaskAsync(hasRules: boolean) {
  return serialize(async () => {
    try {
      if (!await TaskManager.isAvailableAsync()) return false;
      if (await TaskManager.isTaskRegisteredAsync(PREVIOUS_PRICE_ALERT_TASK)) {
        await BackgroundTask.unregisterTaskAsync(PREVIOUS_PRICE_ALERT_TASK);
      }
      const registered = await TaskManager.isTaskRegisteredAsync(PRICE_ALERT_TASK);
      const hasStationRules = stationAlertsEnabled && (await readStationAlerts().catch(() => [])).some(rule => !rule.paused);
      const shouldRegister = hasRules || hasStationRules;
      if (shouldRegister && !registered) {
        const status = await BackgroundTask.getStatusAsync();
        if (status !== BackgroundTask.BackgroundTaskStatus.Available) return false;
        await BackgroundTask.registerTaskAsync(PRICE_ALERT_TASK, { minimumInterval: BACKGROUND_INTERVAL_MINUTES });
      } else if (!shouldRegister && registered) {
        await BackgroundTask.unregisterTaskAsync(PRICE_ALERT_TASK);
      }
      return true;
    } catch { return false; }
  });
}

if (!TaskManager.isTaskDefined(PRICE_ALERT_TASK)) {
  TaskManager.defineTask(PRICE_ALERT_TASK, async () => {
    try {
      const rules = parsePriceAlertRules(await AsyncStorage.getItem(STORAGE_PRICE_ALERTS_KEY));
      const lang: Lang = resolveLang(await AsyncStorage.getItem(STORAGE_LANG_KEY));
      if (!rules.length) {
        await checkStationAlerts(lang, presentPriceAlertNotificationAsync).catch(() => {});
        return BackgroundTask.BackgroundTaskResult.Success;
      }
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 12_000);
        let data: LatestEurope;
        try {
          const response = await fetch(DATA_URL, { cache: "no-store", signal: controller.signal });
          if (!response.ok) return BackgroundTask.BackgroundTaskResult.Failed;
          data = (await response.json()) as LatestEurope;
        } finally { clearTimeout(timeout); }
        if (!Array.isArray(data?.countries) || !data.as_of) return BackgroundTask.BackgroundTaskResult.Failed;
        await checkPriceAlertsAsync(data, i18n[lang]);
        return BackgroundTask.BackgroundTaskResult.Success;
      } finally {
        await checkStationAlerts(lang, presentPriceAlertNotificationAsync).catch(() => {});
      }
    } catch {
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
}
