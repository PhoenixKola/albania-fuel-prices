import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { STORAGE_REWARD_UNTIL_UTC } from "../constants/storage";

type Options = {
  enabled?: boolean;
  unitId: string;
  durationMinutes: number;
};

declare const require: (name: string) => any;

function parseDateMs(iso: string | null) {
  if (!iso) return 0;
  const t = new Date(iso).getTime();
  return Number.isFinite(t) ? t : 0;
}

export function useRewardUnlock(opts: Options) {
  const enabled = opts.enabled ?? true;
  const ad = useMemo(() => {
    if (!enabled || !opts.unitId) return null;
    const { RewardedAd } = require("react-native-google-mobile-ads");
    return RewardedAd.createForAdRequest(opts.unitId);
  }, [enabled, opts.unitId]);

  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [unlockUntilMs, setUnlockUntilMs] = useState<number>(0);
  const [hydrated, setHydrated] = useState(false);

  const durationMs = opts.durationMinutes * 60 * 1000;
  const earningRef = useRef(false);
  const pendingResultRef = useRef<((earned: boolean) => void) | null>(null);

  const unlocked = unlockUntilMs > Date.now();
  const minutesLeft = unlocked ? Math.max(0, Math.ceil((unlockUntilMs - Date.now()) / (60 * 1000))) : 0;

  useEffect(() => {
    const remaining = unlockUntilMs - Date.now();
    if (remaining <= 0) return;
    const timer = setTimeout(() => setUnlockUntilMs(0), Math.min(remaining, 2_147_000_000));
    return () => clearTimeout(timer);
  }, [unlockUntilMs]);

  const loadStored = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_REWARD_UNTIL_UTC);
      setUnlockUntilMs(parseDateMs(raw));
    } finally {
      setHydrated(true);
    }
  }, []);

  const setUnlockForDuration = useCallback(async () => {
    const until = Date.now() + durationMs;
    setUnlockUntilMs(until);
    await AsyncStorage.setItem(STORAGE_REWARD_UNTIL_UTC, new Date(until).toISOString());
  }, [durationMs]);

  useEffect(() => {
    let cancelled = false;

    if (!ad) {
      loadStored();
      return () => {
        cancelled = true;
      };
    }

    const { AdEventType, RewardedAdEventType } = require("react-native-google-mobile-ads");

    // No-fill and network errors are common; retry with backoff so the unlock never stays unavailable.
    let attempts = 0;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    const unsubLoaded = ad.addAdEventListener(RewardedAdEventType.LOADED, () => {
      attempts = 0;
      if (!cancelled) { setLoaded(true); setFailed(false); }
    });

    const unsubError = ad.addAdEventListener(AdEventType.ERROR, () => {
      if (!cancelled) { setLoaded(false); setFailed(true); }
      pendingResultRef.current?.(false);
      pendingResultRef.current = null;
      if (retryTimer) clearTimeout(retryTimer);
      retryTimer = setTimeout(() => { if (!cancelled) ad.load(); }, Math.min(15_000 * 2 ** attempts++, 300_000));
    });

    const unsubClosed = ad.addAdEventListener(AdEventType.CLOSED, () => {
      if (!cancelled) setLoaded(false);
      pendingResultRef.current?.(false);
      pendingResultRef.current = null;
      earningRef.current = false;
      ad.load();
    });

    const unsubEarned = ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, async () => {
      if (earningRef.current) return;
      earningRef.current = true;
      const resolveResult = pendingResultRef.current;
      pendingResultRef.current = null;
      try {
        await setUnlockForDuration();
        resolveResult?.(true);
      } catch {
        resolveResult?.(false);
      }
    });

    (async () => {
      await loadStored();
      if (cancelled) return;
      ad.load();
    })();

    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
      pendingResultRef.current?.(false);
      pendingResultRef.current = null;
      unsubLoaded();
      unsubError();
      unsubClosed();
      unsubEarned();
    };
  }, [ad, loadStored, setUnlockForDuration]);

  const showRewardedAndUnlock = useCallback(async () => {
    if (!enabled || !ad) return false;
    if (!loaded) {
      ad.load();
      return false;
    }
    return new Promise<boolean>((resolve) => {
      earningRef.current = false;
      pendingResultRef.current = resolve;
      ad.show().catch(() => {
        if (pendingResultRef.current === resolve) {
          pendingResultRef.current = null;
          resolve(false);
        }
      });
    });
  }, [ad, enabled, loaded]);

  const refreshStored = useCallback(async () => {
    await loadStored();
  }, [loadStored]);

  return {
    loaded,
    failed,
    hydrated,
    unlocked,
    minutesLeft,
    showRewardedAndUnlock,
    refreshStored
  };
}
