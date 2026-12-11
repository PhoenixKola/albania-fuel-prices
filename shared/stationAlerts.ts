import { eligible, stationGrades, validMoney, type Grade, type PricedStation } from "./stationPrices";

export type StationAlert = {
  stationId: string; grade: Grade; currency: "EUR"; threshold: string;
  direction: "below" | "above"; paused: boolean;
  stationLat: number; stationLon: number;
  lastEvaluatedAt?: string;
};
export const stationAlertKey = (rule: Pick<StationAlert, "stationId" | "grade">) => `${rule.stationId}/${rule.grade}`;
export const STATION_ALERT_LIMIT = 12;

export function validAlert(value: unknown): value is StationAlert {
  const r = value as StationAlert | null;
  return !!r && typeof r.stationId === "string" && /^fr-prix-carburants:\d{1,12}$/.test(r.stationId)
    && stationGrades.includes(r.grade) && r.currency === "EUR" && validMoney(r.threshold)
    && (r.direction === "above" || r.direction === "below") && typeof r.paused === "boolean"
    && Number.isFinite(r.stationLat) && r.stationLat >= 41 && r.stationLat < 52
    && Number.isFinite(r.stationLon) && r.stationLon >= -6 && r.stationLon < 10
    && (r.lastEvaluatedAt === undefined || (typeof r.lastEvaluatedAt === "string"
      && Number.isFinite(Date.parse(r.lastEvaluatedAt)) && new Date(r.lastEvaluatedAt).toISOString() === r.lastEvaluatedAt));
}

export function parseStationAlerts(raw: string | null) {
  try {
    const envelope = JSON.parse(raw ?? "null");
    if (envelope?.schema !== 1 || !Array.isArray(envelope.rules)) return [];
    const unique = new Map<string, StationAlert>();
    for (const rule of envelope.rules.slice(0, 60)) {
      if (validAlert(rule) && !unique.has(stationAlertKey(rule))) unique.set(stationAlertKey(rule), rule);
    }
    return [...unique.values()].slice(0, STATION_ALERT_LIMIT);
  } catch { return []; }
}

export function evaluateStationAlert(rule: StationAlert, station: PricedStation | undefined, now: number) {
  if (!validAlert(rule) || rule.paused || station?.id !== rule.stationId) return { rule, reading: null };
  const price = station.prices.find(p => p.grade === rule.grade);
  if (!price || !validMoney(price.eur) || !eligible(price, now)) return { rule, reading: null };
  const observed = new Date(price.observedAt).toISOString();
  if (rule.lastEvaluatedAt && observed <= rule.lastEvaluatedAt) return { rule, reading: null };
  const next = { ...rule, lastEvaluatedAt: observed };
  const matches = rule.direction === "below" ? Number(price.eur) <= Number(rule.threshold) : Number(price.eur) >= Number(rule.threshold);
  return { rule: next, reading: matches ? price : null };
}
