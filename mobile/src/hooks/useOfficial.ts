import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { timedFetch } from "../utils/timedFetch";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { OFFICIAL_URL } from "../constants/urls";
import { STORAGE_OFFICIAL_CACHE_KEY } from "../constants/storage";
import { readOfficial, type OfficialFile } from "../utils/official";

const REFRESH_MS = 6 * 3_600_000;

type Envelope = { savedAtUtc: string; data: OfficialFile };

export function readOfficialCache(raw: string | null): Envelope | null {
  if (!raw) return null;
  try {
    const env = JSON.parse(raw) as Envelope;
    const data = readOfficial(env?.data);
    return data && typeof env.savedAtUtc === "string" && Number.isFinite(Date.parse(env.savedAtUtc)) ? { savedAtUtc: env.savedAtUtc, data } : null;
  } catch {
    return null;
  }
}

/** Official decisions for the current market; loaded only when needed, cached for offline use. */
export function useOfficial(enabled: boolean, refreshToken = 0) {
  const [file, setFile] = useState<OfficialFile | null>(null);
  const savedAtRef = useRef(0);
  const lastToken = useRef(refreshToken);

  const load = useCallback(async (force: boolean, isCancelled: () => boolean) => {
    if (!savedAtRef.current) {
      const cached = readOfficialCache(await AsyncStorage.getItem(STORAGE_OFFICIAL_CACHE_KEY).catch(() => null));
      if (cached && !isCancelled()) {
        setFile(cached.data);
        savedAtRef.current = Date.parse(cached.savedAtUtc);
      }
    }
    if (!force && savedAtRef.current && Date.now() - savedAtRef.current < REFRESH_MS) return;
    try {
      const res = await timedFetch(OFFICIAL_URL, { headers: { "Cache-Control": "no-cache" } });
      if (!res.ok) return;
      const data = readOfficial(await res.json());
      if (!data || isCancelled()) return;
      savedAtRef.current = Date.now();
      setFile(data);
      await AsyncStorage.setItem(STORAGE_OFFICIAL_CACHE_KEY, JSON.stringify({ savedAtUtc: new Date().toISOString(), data } satisfies Envelope));
    } catch {
      // Offline or unpublished: keep the cached decision, or show nothing.
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const isCancelled = () => cancelled;
    const force = lastToken.current !== refreshToken;
    lastToken.current = refreshToken;
    void load(force, isCancelled);
    const sub = AppState.addEventListener("change", (state) => { if (state === "active") void load(false, isCancelled); });
    return () => {
      cancelled = true;
      sub.remove();
    };
  }, [enabled, refreshToken, load]);

  return file;
}
