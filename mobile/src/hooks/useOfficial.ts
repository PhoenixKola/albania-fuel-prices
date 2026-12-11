import { useEffect, useState } from "react";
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
export function useOfficial(enabled: boolean) {
  const [file, setFile] = useState<OfficialFile | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    (async () => {
      const cached = readOfficialCache(await AsyncStorage.getItem(STORAGE_OFFICIAL_CACHE_KEY).catch(() => null));
      if (cached && !cancelled) setFile(cached.data);
      if (cached && Date.now() - Date.parse(cached.savedAtUtc) < REFRESH_MS) return;
      try {
        const res = await fetch(OFFICIAL_URL, { headers: { "Cache-Control": "no-cache" } });
        if (!res.ok) return;
        const data = readOfficial(await res.json());
        if (!data || cancelled) return;
        setFile(data);
        await AsyncStorage.setItem(STORAGE_OFFICIAL_CACHE_KEY, JSON.stringify({ savedAtUtc: new Date().toISOString(), data } satisfies Envelope));
      } catch {
        // Offline or unpublished: keep the cached decision, or show nothing.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  return file;
}
