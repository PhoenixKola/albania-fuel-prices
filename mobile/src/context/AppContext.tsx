import { checkStationAlerts, stationAlertsEnabled } from "../notifications/stationAlerts";
import { presentPriceAlertNotificationAsync } from "../notifications/priceAlerts";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Alert, AppState, Linking } from "react-native";
import { useReturnInterstitial } from "../hooks/useReturnInterstitial";
import { useRewardUnlock } from "../hooks/useRewardUnlock";

import { ADS_ENABLED, AD_UNITS } from "../constants/ads";
import { useAdsConsent } from "../hooks/useAdsConsent";
import { DATA_URL, PLAY_STORE_URL } from "../constants/urls";
import {
  STORAGE_COMPARE_KEY,
  STORAGE_COUNTRY_KEY,
  STORAGE_CURRENCY_KEY,
  STORAGE_FAVORITES_KEY,
  STORAGE_FUELTYPE_KEY,
  STORAGE_LANG_KEY,
  STORAGE_STATIONS_RADIUS_KEY,
} from "../constants/storage";
import { i18n, resolveLang, type Lang, type TDict } from "../i18n";
import type { FuelType, LatestEurope, CountryPrices } from "../types/fuel";
import { useAsyncStorageState } from "../hooks/useAsyncStorageState";
import { useFuelData } from "../hooks/useFuelData";
import { useTheme, type ThemePreference } from "../hooks/useTheme";
import { useFxRates } from "../hooks/useFxRates";
import { useTrends, type Trends } from "../hooks/useTrends";
import { usePriceAlerts } from "../hooks/usePriceAlerts";
import { hapticSuccess } from "../utils/haptics";
import { useUserLocation } from "../hooks/useUserLocation";
import { useNearbyStations } from "../hooks/useNearbyStations";
import { useRatePrompt } from "../hooks/useRatePrompt";
import { getCurrencyForCountry } from "../utils/currency";
import { hasRate } from "../utils/money";

declare const require: (name: string) => any;

export type CurrencyMode = "eur" | "local";

function parseStringArray(raw: string) {
  try {
    const j = JSON.parse(raw);
    if (!Array.isArray(j)) return [];
    return j.filter((x) => typeof x === "string");
  } catch {
    return [];
  }
}

export const FREE_MAX_RADIUS_M = 10000;
export const STATION_RADII_M = [2000, 5000, 10000, 30000, 50000] as const;

type RewardPlaceholder = {
  unlocked: boolean;
  loaded: boolean;
  failed: boolean;
  hydrated: boolean;
  minutesLeft: number;
  showRewardedAndUnlock: () => Promise<boolean>;
  refreshStored: () => Promise<void>;
};

type AppContextType = {
  theme: ReturnType<typeof useTheme>["theme"];
  themeName: ReturnType<typeof useTheme>["themeName"];
  themePreference: ThemePreference;
  setThemePreference: (v: ThemePreference) => void;
  toggleTheme: () => void;

  lang: Lang;
  setLang: (v: Lang | ((p: Lang) => Lang)) => void;
  toggleLang: () => void;
  t: TDict;

  country: string;
  setCountry: (c: string) => void;
  setCountryTracked: (c: string) => void;
  fuelType: FuelType;
  setFuelType: (v: FuelType | ((p: FuelType) => FuelType)) => void;

  favorites: string[];
  toggleFavorite: (c: string) => void;

  compareCountries: string[];
  addCompare: (c: string) => void;
  removeCompare: (c: string) => void;
  applyCompareSet: (cs: string[]) => void;
  maxCompare: number;

  currencyMode: CurrencyMode;
  setCurrencyMode: (v: CurrencyMode | ((p: CurrencyMode) => CurrencyMode)) => void;
  effectiveCurrencyMode: CurrencyMode;
  currency: string;
  canLocal: boolean;

  radiusM: number;
  setRadiusM: (v: number | ((p: number) => number)) => void;

  data: LatestEurope | null;
  prevSelected: CountryPrices | null;
  cacheSavedAtUtc: string | null;
  isFromCache: boolean;
  error: string;
  loading: boolean;
  refreshing: boolean;
  countries: string[];
  selected: CountryPrices | null;

  fxRates: Record<string, number> | null;
  trends: Trends | null;
  /** Bumped by refreshAll so screen-level feeds (official decisions) refetch too. */
  refreshToken: number;
  priceAlerts: ReturnType<typeof usePriceAlerts>;

  loc: ReturnType<typeof useUserLocation>;
  nearby: ReturnType<typeof useNearbyStations>;

  reward: RewardPlaceholder;
  rate: ReturnType<typeof useRatePrompt>;

  adUnitId: string;
  canLoadAds: boolean;
  privacyOptions: boolean;
  showPrivacyOptions: () => Promise<boolean>;

  refreshAll: () => void;
  markMapsOpened: () => void;

  openRewardModal: (after?: () => void) => void;
  closeRewardModal: (suppress: boolean) => void;
  onRewardContinue: () => void;
  onRewardWatch: () => Promise<void>;
  rewardModalOpen: boolean;
  canAskReward: boolean;

  rateOpen: boolean;
  setRateOpen: (v: boolean) => void;
  openStoreReview: () => Promise<void>;
  openFeedback: () => Promise<void>;
  showToast: (message: string, durationMs?: number) => void;
  toastMessage: string | null;
};

const AppContext = createContext<AppContextType | null>(null);

export function useApp(): AppContextType {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be inside AppProvider");
  return ctx;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { theme, themeName, themePreference, setThemePreference, toggleTheme } = useTheme();

  const { value: lang, setValue: setLang } = useAsyncStorageState<Lang>(STORAGE_LANG_KEY, resolveLang(null), {
    deserialize: resolveLang,
  });

  const { value: radiusM, setValue: setRadiusM, hydrated: radiusHydrated } = useAsyncStorageState<number>(STORAGE_STATIONS_RADIUS_KEY, 5000, {
    deserialize: (raw) => {
      const n = Number(raw);
      return n === 2000 || n === 5000 || n === 10000 || n === 30000 || n === 50000 ? n : 5000;
    },
    serialize: (v) => String(v),
  });

  const { value: country, setValue: setCountry } = useAsyncStorageState<string>(STORAGE_COUNTRY_KEY, "Albania");

  const { value: fuelType, setValue: setFuelType } = useAsyncStorageState<FuelType>(STORAGE_FUELTYPE_KEY, "diesel", {
    deserialize: (raw) => (raw === "gasoline95" || raw === "lpg" || raw === "diesel" ? raw : "diesel"),
  });

  const { value: favorites, setValue: setFavorites } = useAsyncStorageState<string[]>(STORAGE_FAVORITES_KEY, [], {
    serialize: (v) => JSON.stringify(v),
    deserialize: parseStringArray,
  });

  const { value: compareCountries, setValue: setCompareCountries } = useAsyncStorageState<string[]>(
    STORAGE_COMPARE_KEY,
    [],
    { serialize: (v) => JSON.stringify(v), deserialize: parseStringArray }
  );

  const { value: currencyMode, setValue: setCurrencyMode } = useAsyncStorageState<CurrencyMode>(
    STORAGE_CURRENCY_KEY,
    "eur",
    { deserialize: (raw) => (raw === "local" ? "local" : "eur") }
  );

  const loc = useUserLocation();
  const nearby = useNearbyStations({ center: loc.coords, radiusM, knownAlbanianPlace: loc.mode === "city" });

  const t = i18n[lang];

  const { data, prevSelected, cacheSavedAtUtc, isFromCache, error, loading, refreshing, countries, selected, refresh } =
    useFuelData({ url: DATA_URL, country });

  const fx = useFxRates();
  const { trends, refresh: refreshTrends } = useTrends();
  const [refreshToken, setRefreshToken] = useState(0);
  const priceAlerts = usePriceAlerts(isFromCache ? null : data, t);
  useEffect(() => {
    if (!stationAlertsEnabled) return;
    const check = () => { void checkStationAlerts(lang, presentPriceAlertNotificationAsync).catch(() => {}); };
    check();
    const subscription = AppState.addEventListener("change", state => { if (state === "active") check(); });
    return () => subscription.remove();
  }, [lang]);

  const { canLoadAds, privacyOptions, showPrivacyOptions } = useAdsConsent(ADS_ENABLED);
  const adUnitId = canLoadAds ? AD_UNITS.banner : "";
  const interstitialUnitId = canLoadAds ? AD_UNITS.interstitial : "";
  const { markMapsOpened } = useReturnInterstitial({
    enabled: canLoadAds,
    unitId: interstitialUnitId,
    cooldownMs: 2 * 60 * 1000,
    maxPerSession: 3,
    minBackgroundMs: 1200
  });

  const rewardedUnitId = canLoadAds ? AD_UNITS.rewarded : "";
  const reward = useRewardUnlock({ enabled: canLoadAds, unitId: rewardedUnitId, durationMinutes: 30 });

  const maxCompare = reward.unlocked ? 5 : 3;

  // 30/50 km are rewarded radii: once the unlock lapses, fall back to the largest free one.
  useEffect(() => {
    if (!radiusHydrated || !reward.hydrated || reward.unlocked) return;
    if (radiusM > FREE_MAX_RADIUS_M) setRadiusM(FREE_MAX_RADIUS_M);
  }, [radiusHydrated, reward.hydrated, reward.unlocked, radiusM, setRadiusM]);

  const rate = useRatePrompt({ threshold: 4, cooldownDays: 7 });


  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string, durationMs = 1800) => {
    setToastMessage(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, durationMs);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const toggleThemeTracked = useCallback(() => {
    const next = themeName === "light" ? "dark" : "light";
    toggleTheme();
    showToast(next === "dark" ? t.toastThemeDark : t.toastThemeLight);
  }, [themeName, toggleTheme, showToast, t]);

  const setThemePreferenceTracked = useCallback(
    (next: ThemePreference) => {
      setThemePreference(next);
      if (next === "dark") showToast(t.toastThemeDark);
      else if (next === "light") showToast(t.toastThemeLight);
    },
    [setThemePreference, showToast, t]
  );

  const setLangTracked = useCallback<AppContextType["setLang"]>(
    (next) => {
      const nextLang = typeof next === "function" ? next(lang) : next;
      setLang(next);
      if (nextLang !== lang) showToast(i18n[nextLang].toastLanguageChanged);
    },
    [lang, setLang, showToast]
  );

  const setCurrencyModeTracked = useCallback<AppContextType["setCurrencyMode"]>(
    (next) => {
      const nextMode = typeof next === "function" ? next(currencyMode) : next;
      setCurrencyMode(next);
      if (nextMode === currencyMode) return;
      showToast(nextMode === "eur" ? t.toastCurrencyEUR : t.toastCurrencyLocal);
    },
    [currencyMode, setCurrencyMode, showToast, t]
  );

  const toggleLang = useCallback(() => setLangTracked((p) => (p === "en" ? "sq" : "en")), [setLangTracked]);

  const toggleFavorite = useCallback((c: string) => {
    setFavorites((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [c, ...prev]));
  }, [setFavorites]);

  const addCompare = useCallback((c: string) => {
    setCompareCountries((prev) => {
      if (prev.includes(c)) return prev;
      if (prev.length >= maxCompare) return prev;
      return [...prev, c];
    });
  }, [setCompareCountries, maxCompare]);

  const removeCompare = useCallback((c: string) => {
    setCompareCountries((prev) => prev.filter((x) => x !== c));
  }, [setCompareCountries]);

  const applyCompareSet = useCallback((countriesToApply: string[]) => {
    setCompareCountries(countriesToApply);
  }, [setCompareCountries]);

  const [rewardModalOpen, setRewardModalOpen] = useState(false);
  const pendingActionRef = useRef<null | (() => void)>(null);

  const { value: rewardPromptCooldownUntil, setValue: setRewardPromptCooldownUntil } = useAsyncStorageState<number>(
    "reward_prompt_cooldown_until_utc_ms",
    0,
    {
      deserialize: (raw) => {
        const n = Number(raw);
        return Number.isFinite(n) ? n : 0;
      },
      serialize: (v) => String(v),
    }
  );

  const nowMs = Date.now();
  const canAskReward = canLoadAds && !reward.unlocked && nowMs >= rewardPromptCooldownUntil;

  const suppressRewardPromptFor30Min = () => {
    setRewardPromptCooldownUntil(Date.now() + 30 * 60 * 1000);
  };

  const openRewardModal = useCallback(
    (after?: () => void) => {
      if (!canLoadAds) { showToast(t.adOptionsUnavailable); return; }
      pendingActionRef.current = after ?? null;
      setRewardModalOpen(true);
    },
    [canLoadAds, showToast, t]
  );

  const closeRewardModal = useCallback(
    (suppress: boolean) => {
      if (suppress) suppressRewardPromptFor30Min();
      setRewardModalOpen(false);
      pendingActionRef.current = null;
    },
    [setRewardPromptCooldownUntil]
  );

  const onRewardContinue = useCallback(() => {
    closeRewardModal(true);
    showToast(t.toastRewardsLater);
  }, [closeRewardModal, showToast, t]);

  const onRewardWatch = useCallback(async () => {
    const unlocked = await reward.showRewardedAndUnlock();
    if (!unlocked) {
      showToast(t.toastRewardsLater);
      return;
    }
    const act = pendingActionRef.current;
    closeRewardModal(false);
    hapticSuccess();
    showToast(t.toastRewardsUnlocked);
    act?.();
  }, [reward, closeRewardModal, showToast, t]);

  const refreshAll = useCallback(() => {
    showToast(t.toastRefreshing);
    nearby.refresh?.();
    refresh();
    void refreshTrends();
    void fx.refresh();
    setRefreshToken((n) => n + 1);
    void checkStationAlerts(lang, presentPriceAlertNotificationAsync).catch(() => {});
  }, [nearby.refresh, refresh, refreshTrends, fx.refresh, showToast, t, lang]);

  const [rateOpen, setRateOpen] = useState(false);

  useEffect(() => {
    if (!rateOpen && rate.canShow) setRateOpen(true);
  }, [rate.canShow, rateOpen]);

  const setCountryTracked = useCallback(
    (c: string) => {
      setCountry(c);
      rate.track("country_change");
    },
    [setCountry, rate]
  );

  const onOpenExternalMapTracked = useCallback(() => {
    markMapsOpened();
    rate.track("open_map");
  }, [markMapsOpened, rate]);

  const tryOpenUrl = useCallback(async (url: string) => {
    try {
      await Linking.openURL(url);
      return true;
    } catch {
      return false;
    }
  }, []);

  const openFeedback = useCallback(async () => {
    showToast(t.toastOpeningFeedback);
    const subject = encodeURIComponent(t.feedbackSubject);
    const body = encodeURIComponent(t.feedbackBody);
    const to = "fenixkola@gmail.com";
    const mailto = `mailto:${to}?subject=${subject}&body=${body}`;
    const opened = await tryOpenUrl(mailto);
    if (opened) return;

    const gmailCompose = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${subject}&body=${body}`;
    const openedGmail = await tryOpenUrl(gmailCompose);
    if (!openedGmail) {
      Alert.alert(t.noEmailTitle, t.noEmailBody(to));
    }
  }, [showToast, t, tryOpenUrl]);

  const openStoreReview = useCallback(async () => {
    showToast(t.toastOpeningStore);
    rate.markRated();
    setRateOpen(false);
    const url = PLAY_STORE_URL;
    const opened = await tryOpenUrl(url);
    if (!opened) {
      Alert.alert(t.storeUnavailableTitle, t.storeUnavailableBody);
    }
  }, [rate, showToast, t, tryOpenUrl]);

  const currency = useMemo(() => getCurrencyForCountry(country), [country]);
  const canLocal = useMemo(() => currency !== "EUR" && hasRate(currency, fx.rates), [currency, fx.rates]);
  const effectiveCurrencyMode: CurrencyMode = currencyMode === "local" && canLocal ? "local" : "eur";

  const value = useMemo<AppContextType>(
    () => ({
      theme,
      themeName,
      themePreference,
      setThemePreference: setThemePreferenceTracked,
      toggleTheme: toggleThemeTracked,
      lang,
      setLang: setLangTracked,
      toggleLang,
      t,
      country,
      setCountry,
      setCountryTracked,
      fuelType,
      setFuelType,
      favorites,
      toggleFavorite,
      compareCountries,
      addCompare,
      removeCompare,
      applyCompareSet,
      maxCompare,
      currencyMode,
      setCurrencyMode: setCurrencyModeTracked,
      effectiveCurrencyMode,
      currency,
      canLocal,
      radiusM,
      setRadiusM,
      data,
      prevSelected,
      cacheSavedAtUtc,
      isFromCache,
      error,
      loading,
      refreshing,
      countries,
      selected,
      fxRates: fx.rates,
      trends,
      refreshToken,
      priceAlerts,
      loc,
      nearby,
      reward,
      rate,
      adUnitId,
      canLoadAds,
      privacyOptions,
      showPrivacyOptions,
      refreshAll,
      markMapsOpened: onOpenExternalMapTracked,
      openRewardModal,
      closeRewardModal,
      onRewardContinue,
      onRewardWatch,
      rewardModalOpen,
      canAskReward,
      rateOpen,
      setRateOpen,
      openStoreReview,
      openFeedback,
      showToast,
      toastMessage,
    }),
    [
      theme,
      themeName,
      themePreference,
      setThemePreferenceTracked,
      toggleThemeTracked,
      lang,
      setLangTracked,
      toggleLang,
      t,
      country,
      setCountry,
      setCountryTracked,
      fuelType,
      setFuelType,
      favorites,
      compareCountries,
      maxCompare,
      currencyMode,
      setCurrencyModeTracked,
      effectiveCurrencyMode,
      currency,
      canLocal,
      radiusM,
      setRadiusM,
      data,
      prevSelected,
      cacheSavedAtUtc,
      isFromCache,
      error,
      loading,
      refreshing,
      countries,
      selected,
      fx.rates,
      trends,
      refreshToken,
      priceAlerts,
      loc,
      nearby,
      reward,
      rate,
      adUnitId,
      canLoadAds,
      privacyOptions,
      showPrivacyOptions,
      refreshAll,
      onOpenExternalMapTracked,
      openRewardModal,
      closeRewardModal,
      onRewardContinue,
      onRewardWatch,
      rewardModalOpen,
      canAskReward,
      rateOpen,
      setRateOpen,
      openStoreReview,
      openFeedback,
      showToast,
      toastMessage,
      toggleFavorite,
      addCompare,
      removeCompare,
      applyCompareSet,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
