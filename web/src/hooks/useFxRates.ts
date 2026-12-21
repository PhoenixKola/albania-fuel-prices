import { useEffect } from "react";
import { useLocalStorageState } from "./useLocalStorageState";
import { STORAGE_FX_KEY } from "../config/constants";

type FxCache = { fetchedAtUtc: string; date: string; rates: Record<string, number> };

const FX_URLS = [
  "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/eur.json",
  "https://latest.currency-api.pages.dev/v1/currencies/eur.json",
];
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const RETRY_DELAYS_MS = [30_000, 120_000];

function normalizeRates(rates: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [code, value] of Object.entries((rates ?? {}) as Record<string, unknown>)) {
    const n = Number(value);
    if (Number.isFinite(n) && n > 0) out[code.toUpperCase()] = n;
  }
  return out;
}

export function parseFxCache(raw: string): FxCache | null {
  try {
    const value = JSON.parse(raw) as Partial<FxCache> | null;
    if (!value || typeof value.fetchedAtUtc !== "string" || typeof value.date !== "string") return null;
    const rates = normalizeRates(value.rates);
    return rates.USD ? { fetchedAtUtc: value.fetchedAtUtc, date: value.date, rates } : null;
  } catch {
    return null;
  }
}

export function fxCacheIsFresh(cache: FxCache | null, now = Date.now()) {
  const age = cache ? now - Date.parse(cache.fetchedAtUtc) : NaN;
  return age >= 0 && age <= ONE_DAY_MS;
}

async function fetchRates(): Promise<FxCache | null> {
  for (const url of FX_URLS) {
    try {
      const response = await fetch(url);
      if (!response.ok) continue;
      const body = await response.json();
      const rates = normalizeRates(body?.eur);
      if (rates.USD) return { fetchedAtUtc: new Date().toISOString(), date: String(body?.date ?? ""), rates };
    } catch {
      // Try the mirror; the EUR fuel tools keep working without rates.
    }
  }
  return null;
}

const cacheOptions = { deserialize: parseFxCache, serialize: (value: FxCache | null) => JSON.stringify(value) };

export function useFxRates() {
  const [cache, setCache] = useLocalStorageState<FxCache | null>(STORAGE_FX_KEY, null, cacheOptions);
  const fresh = fxCacheIsFresh(cache);

  useEffect(() => {
    if (fresh) return;
    let cancelled = false;
    let timer: number | undefined;
    const attempt = async (retry: number) => {
      const next = await fetchRates();
      if (cancelled) return;
      if (next) setCache(next);
      else if (retry < RETRY_DELAYS_MS.length) timer = window.setTimeout(() => void attempt(retry + 1), RETRY_DELAYS_MS[retry]);
    };
    void attempt(0);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [fresh, setCache]);

  return { rates: cache?.rates ?? null, date: cache?.date ?? null };
}
