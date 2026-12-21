import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { timedFetch } from "../utils/timedFetch";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { STORAGE_FX_KEY } from "../constants/storage";

type FxCache = {
  fetchedAtUtc: string;
  date: string;
  base: "EUR";
  rates: Record<string, number>;
};

// The API publishes the same file on two hosts; the second answers when jsDelivr is unreachable.
const FX_URLS = [
  "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/eur.json",
  "https://latest.currency-api.pages.dev/v1/currencies/eur.json",
];
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function safeParse(raw: string | null): FxCache | null {
  if (!raw) return null;
  try {
    const j = JSON.parse(raw);
    if (!j || typeof j !== "object") return null;
    if (typeof j.fetchedAtUtc !== "string") return null;
    if (typeof j.date !== "string") return null;
    if (j.base !== "EUR") return null;
    if (!j.rates || typeof j.rates !== "object") return null;
    return j as FxCache;
  } catch {
    return null;
  }
}

function normalizeRatesToUpper(rates: Record<string, any>) {
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(rates)) {
    const n = typeof v === "number" ? v : Number(v);
    if (Number.isFinite(n)) out[k.toUpperCase()] = n;
  }
  return out;
}

export function useFxRates() {
  const [cache, setCache] = useState<FxCache | null>(null);
  const [loading, setLoading] = useState(false);
  const cacheRef = useRef<FxCache | null>(null);
  const inFlight = useRef(false);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setLoading(true);
    try {
      for (const url of FX_URLS) {
        try {
          const r = await timedFetch(url, {}, 10_000);
          if (!r.ok) continue;
          const json = await r.json();
          const rates = normalizeRatesToUpper((json?.eur ?? {}) as Record<string, any>);
          if (!Number.isFinite(rates.ALL)) continue;
          const next: FxCache = { fetchedAtUtc: new Date().toISOString(), date: String(json?.date ?? ""), base: "EUR", rates };
          cacheRef.current = next;
          setCache(next);
          await AsyncStorage.setItem(STORAGE_FX_KEY, JSON.stringify(next)).catch(() => {});
          return;
        } catch {
          // try the next host
        }
      }
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  }, []);

  const refreshIfStale = useCallback(async () => {
    if (!cacheRef.current) {
      const parsed = safeParse(await AsyncStorage.getItem(STORAGE_FX_KEY).catch(() => null));
      if (parsed) {
        cacheRef.current = parsed;
        setCache(parsed);
      }
    }
    const existing = cacheRef.current;
    const fetchedAt = existing?.fetchedAtUtc ? new Date(existing.fetchedAtUtc).getTime() : 0;
    const stale = !fetchedAt || Date.now() - fetchedAt > ONE_DAY_MS;
    if (stale || !Number.isFinite(existing?.rates.ALL)) await refresh();
  }, [refresh]);

  useEffect(() => {
    void refreshIfStale();
    const sub = AppState.addEventListener("change", (state) => { if (state === "active") void refreshIfStale(); });
    return () => sub.remove();
  }, [refreshIfStale]);

  return { rates: cache?.rates ?? null, date: cache?.date ?? null, loading, refresh };
}
