import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { stationQuery } from "../../../shared/stationPrices";
import { evaluateStationAlert, parseStationAlerts, stationAlertKey, STATION_ALERT_LIMIT, validAlert, type StationAlert } from "../../../shared/stationAlerts";

const KEY = "station_price_alerts_v1";
export const stationAlertsEnabled = process.env.EXPO_PUBLIC_FR_STATION_PILOT === "true"
  && process.env.EXPO_PUBLIC_FR_STATION_ALERTS === "true";
const query = stationQuery("https://karburantisot.com/station-data/fr");
const read = async () => parseStationAlerts(await AsyncStorage.getItem(KEY));
const write = (rules: StationAlert[]) => AsyncStorage.setItem(KEY, JSON.stringify({ schema: 1, rules }));
let pending: Promise<unknown> = Promise.resolve();
function serialized<T>(run: () => Promise<T>) {
  const result = pending.then(run, run);
  pending = result.catch(() => {});
  return result;
}

export const readStationAlerts = read;
export function changeStationAlert(key: string, rule: StationAlert | null) {
  return serialized(async () => {
    const rules = await read();
    if (!stationAlertsEnabled) return rules;
    if (rule && (!validAlert(rule) || stationAlertKey(rule) !== key)) throw new Error("Invalid station alert");
    const old = rules.find(item => stationAlertKey(item) === key);
    if (rule && !old && rules.length >= STATION_ALERT_LIMIT) throw new Error("Station alert limit reached");
    const remaining = rules.filter(item => stationAlertKey(item) !== key);
    const next = rule ? [{ ...rule, lastEvaluatedAt: old?.lastEvaluatedAt }, ...remaining] : remaining;
    await write(next);
    return next;
  });
}

let lastRun = -Infinity;
export function checkStationAlerts(lang: "en" | "sq", notify: (title: string, body: string) => Promise<boolean>) {
  if (!stationAlertsEnabled) return Promise.resolve();
  return serialized(async () => {
    const started = Date.now();
    if (started - lastRun < 15 * 60_000) return;
    const rules = await read();
    if (!rules.some(r => !r.paused) || !(await Notifications.getPermissionsAsync()).granted) return;
    lastRun = started;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    const next = [...rules];
    const messages: string[] = [];
    try {
      for (let i = 0; i < rules.length && !controller.signal.aborted; i++) {
        const r = rules[i];
        if (r.paused) continue;
        // These are public station coordinates, used locally to select coarse static tiles.
        const result = await query({ lat: r.stationLat, lon: r.stationLon }, 10, controller.signal);
        if (result.status !== "ok" || result.cached) continue;
        const station = result.stations.find(s => s.id === r.stationId);
        const evaluation = evaluateStationAlert(r, station, Date.now());
        next[i] = evaluation.rule;
        if (evaluation.reading && station) {
          const price = evaluation.reading;
          messages.push(`${station.address}, ${station.city} · FR · ${price.grade} ${price.eur} EUR/L\n${price.observedAt.replace("T", " ").slice(0,16)} UTC · prix-carburants.gouv.fr`);
        }
      }
      if (next.some((rule, i) => rule !== rules[i])) await write(next);
      for (const message of messages) await notify(lang === "sq" ? "Alarm për çmimin në stacion" : "Station price alert", message);
    } finally { clearTimeout(timer); }
  });
}
