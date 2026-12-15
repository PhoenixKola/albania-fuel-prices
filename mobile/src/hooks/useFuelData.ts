import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { AppState } from "react-native";
import type { LatestEurope } from "../types/fuel";
import { STORAGE_FUEL_CACHE_KEY, STORAGE_FUEL_PREV_KEY } from "../constants/storage";
import { acceptFuelRefresh, MAX_FUEL_BYTES, previousFuelPublication, readFuelCache, type FuelCacheEntry } from "../utils/fuelCache";
import { validFuelPayload } from "../utils/validateFuel";

const cacheKeys = [STORAGE_FUEL_CACHE_KEY, STORAGE_FUEL_PREV_KEY];

function readStoredPublications() {
  return AsyncStorage.multiGet(cacheKeys).then(entries => {
    const stored = new Map(entries);
    const current = readFuelCache(stored.get(STORAGE_FUEL_CACHE_KEY) ?? null);
    const earlier = readFuelCache(stored.get(STORAGE_FUEL_PREV_KEY) ?? null);
    return { current, previous: previousFuelPublication(current?.data ?? null, earlier?.data ?? null) };
  }).catch(() => ({ current: null, previous: null }));
}

async function fetchPublication(url: string, signal: AbortSignal) {
  const response = await fetch(url, { cache: "no-store", signal });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
  if (Number(response.headers.get("content-length")) > MAX_FUEL_BYTES) throw new Error("Fuel data is too large");
  const body = await response.text();
  if (body.length > MAX_FUEL_BYTES) throw new Error("Fuel data is too large");
  const json: unknown = JSON.parse(body);
  if (!validFuelPayload(json)) throw new Error("Invalid fuel data");
  return json;
}

export function useFuelData({ url, country }: { url: string; country: string }) {

  const [data, setData] = useState<LatestEurope | null>(null);
  const [prevData, setPrevData] = useState<LatestEurope | null>(null);
  const [cacheSavedAtUtc, setCacheSavedAtUtc] = useState<string | null>(null);
  const [isFromCache, setIsFromCache] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const cache = useRef<ReturnType<typeof readStoredPublications> | null>(null);
  const snapshot = useRef<{ current: LatestEurope | null; previous: LatestEurope | null }>({ current: null, previous: null });
  const pending = useRef<AbortController | null>(null);
  const lastAttempt = useRef(0);

  const load = useCallback(async (isRefresh: boolean) => {
    if (pending.current) return;
    if (isRefresh) setRefreshing(true);
    lastAttempt.current = Date.now();
    setError("");
    const controller = new AbortController();
    pending.current = controller;
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; controller.abort(); }, 12_000);
    try {
      cache.current ??= readStoredPublications();
      const restore = cache.current.then(({ current, previous }) => {
        if (!current || pending.current !== controller || snapshot.current.current) return;
        snapshot.current = { current: current.data, previous };
        setData(current.data);
        setPrevData(previous);
        setCacheSavedAtUtc(current.savedAtUtc);
        setIsFromCache(true);
      });
      const [, result] = await Promise.allSettled([restore, fetchPublication(url, controller.signal)]);
      if (pending.current !== controller) return;
      if (timedOut) throw new Error("Fuel update timed out");
      if (result.status === "rejected") throw result.reason;
      const before = snapshot.current;
      const next = acceptFuelRefresh(result.value, before.current, before.previous);
      if (!next) throw new Error("The fuel feed returned an older publication");
      snapshot.current = next;
      setData(next.current);
      setPrevData(next.previous);
      const nowIso = new Date().toISOString();
      setCacheSavedAtUtc(nowIso);
      setIsFromCache(false);

      const saved = (item: LatestEurope) => JSON.stringify({ data: item, savedAtUtc: nowIso } satisfies FuelCacheEntry);
      const entries: [string, string][] = [[STORAGE_FUEL_CACHE_KEY, saved(next.current)]];
      // An empty previous envelope is also understood by older installed builds.
      if (before.previous !== next.previous) entries.push([STORAGE_FUEL_PREV_KEY, next.previous ? saved(next.previous) : ""]);
      await AsyncStorage.multiSet(entries).catch(() => {});
    } catch (e) {
      if (pending.current === controller) setError(e instanceof Error ? e.message : String(e));
    } finally {
      clearTimeout(timer);
      if (pending.current === controller) {
        pending.current = null;
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [url]);

  useEffect(() => {
    void load(false);
    const refreshIfDue = () => {
      if (AppState.currentState === "active" && Date.now() - lastAttempt.current >= 5 * 60_000) void load(false);
    };
    const sub = AppState.addEventListener("change", state => { if (state === "active") refreshIfDue(); });
    const timer = setInterval(refreshIfDue, 60_000);
    return () => {
      sub.remove();
      clearInterval(timer);
      pending.current?.abort();
      pending.current = null;
    };
  }, [load]);

  const countries = useMemo(() => (data?.countries ?? []).map(c => c.country), [data]);
  const selected = useMemo(() => data?.countries.find(c => c.country === country) ?? null, [data, country]);
  const prevSelected = useMemo(() => prevData?.countries.find(c => c.country === country) ?? null, [prevData, country]);
  const refresh = useCallback(() => load(true), [load]);
  return { data, prevData, prevSelected, cacheSavedAtUtc, isFromCache, error, loading, refreshing, countries, selected, refresh };
}
