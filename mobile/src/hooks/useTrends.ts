import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { timedFetch } from "../utils/timedFetch";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { TRENDS_URL } from "../constants/urls";
import type { FuelType } from "../types/fuel";

export type Trends = {
  unit: "EUR_per_liter";
  generated_at_utc: string;
  dates: string[];
  countries: Record<
    string,
    {
      gasoline95: Array<number | null>;
      diesel: Array<number | null>;
      lpg: Array<number | null>;
    }
  >;
};

const CACHE_KEY = "trends_cache_v1";
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

type CacheEnvelope = {
  savedAtMs: number;
  data: Trends;
};

function safeParse(raw: string | null): CacheEnvelope | null {
  if (!raw) return null;
  try {
    const j = JSON.parse(raw);
    if (!j?.data?.dates || !Array.isArray(j.data.dates) || typeof j.savedAtMs !== "number") return null;
    return j as CacheEnvelope;
  } catch {
    return null;
  }
}

export function getTrendSeries(trends: Trends | null, country: string, fuelType: FuelType): Array<number | null> | null {
  const row = trends?.countries?.[country];
  if (!row) return null;
  const series = fuelType === "gasoline95" ? row.gasoline95 : fuelType === "diesel" ? row.diesel : row.lpg;
  if (!Array.isArray(series) || !series.some((v) => typeof v === "number")) return null;
  return series;
}

/** Change in EUR between the latest point and the point closest to 7 days earlier. */
export function getWeeklyDeltaEur(trends: Trends | null, country: string, fuelType: FuelType): number | null {
  const series = getTrendSeries(trends, country, fuelType);
  if (!series || !trends) return null;

  let lastIdx = -1;
  for (let i = series.length - 1; i >= 0; i--) {
    if (typeof series[i] === "number") {
      lastIdx = i;
      break;
    }
  }
  if (lastIdx < 0) return null;

  const lastDate = new Date(trends.dates[lastIdx]);
  let refIdx = -1;
  for (let i = lastIdx - 1; i >= 0; i--) {
    if (typeof series[i] !== "number") continue;
    const ageDays = (lastDate.getTime() - new Date(trends.dates[i]).getTime()) / 86400000;
    if (ageDays >= 7 && ageDays <= 14) { refIdx = i; break; }
  }
  if (refIdx < 0) return null;

  return (series[lastIdx] as number) - (series[refIdx] as number);
}

/**
 * Weekly trend series, cache-first. Fails silently (null) so every consumer treats trends as an
 * optional enhancement. Refreshed on resume once the cache is stale, and on demand.
 */
export function useTrends() {
  const [trends, setTrends] = useState<Trends | null>(null);
  const savedAtRef = useRef(0);
  const inFlight = useRef(false);

  const load = useCallback(async (force: boolean) => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      if (!savedAtRef.current) {
        const cached = safeParse(await AsyncStorage.getItem(CACHE_KEY).catch(() => null));
        if (cached) {
          setTrends(cached.data);
          savedAtRef.current = cached.savedAtMs;
        }
      }
      if (!force && savedAtRef.current && Date.now() - savedAtRef.current <= CACHE_TTL_MS) return;
      const r = await timedFetch(TRENDS_URL, { cache: "no-store" });
      if (!r.ok) return;
      const json = (await r.json()) as Trends;
      if (!Array.isArray(json?.dates) || !json.dates.length || !json.countries) return;
      savedAtRef.current = Date.now();
      setTrends(json);
      AsyncStorage.setItem(CACHE_KEY, JSON.stringify({ savedAtMs: savedAtRef.current, data: json } as CacheEnvelope)).catch(() => {});
    } catch {
      // offline — cached data (if any) stays on screen
    } finally {
      inFlight.current = false;
    }
  }, []);

  useEffect(() => {
    void load(false);
    const sub = AppState.addEventListener("change", (state) => { if (state === "active") void load(false); });
    return () => sub.remove();
  }, [load]);

  const refresh = useCallback(() => load(true), [load]);
  return { trends, refresh };
}
