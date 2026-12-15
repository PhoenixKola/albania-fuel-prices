import { useCallback, useEffect, useState } from "react";
import type { TDict } from "../i18n";
import type { FuelType, LatestEurope } from "../types/fuel";
import {
  changePriceAlertRule,
  checkPriceAlertsAsync,
  readPriceAlertRules,
  requestPriceAlertPermissionAsync,
  syncPriceAlertBackgroundTaskAsync,
  type PriceAlertRule,
} from "../notifications/priceAlerts";

export type { PriceAlertRule } from "../notifications/priceAlerts";

export function usePriceAlerts(data: LatestEurope | null, t: TDict) {
  const [rules, setRules] = useState<PriceAlertRule[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [backgroundAvailable, setBackgroundAvailable] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    readPriceAlertRules().then(async stored => {
      if (!active) return;
      setRules(stored);
      setHydrated(true);
      const available = await syncPriceAlertBackgroundTaskAsync(stored.length > 0);
      if (active) setBackgroundAvailable(available);
    }).catch(() => { if (active) setHydrated(true); });
    return () => { active = false; };
  }, []);

  const saveRule = useCallback(async (id: string, rule: PriceAlertRule | null) => {
    const next = await changePriceAlertRule(id, rule);
    setRules(next);
    const available = await syncPriceAlertBackgroundTaskAsync(next.length > 0);
    setBackgroundAvailable(available);
    return available;
  }, []);

  const upsertRule = useCallback(async (country: string, fuelType: FuelType, direction: "below" | "above", targetEur: number) => {
    if (!await requestPriceAlertPermissionAsync()) return "permission" as const;
    const id = `${country}_${fuelType}`;
    return await saveRule(id, { id, country, fuelType, direction, targetEur, createdAtUtc: new Date().toISOString() }) ? "saved" as const : "foreground" as const;
  }, [saveRule]);

  const removeRule = useCallback((id: string) => saveRule(id, null), [saveRule]);
  const getRule = useCallback((country: string, fuelType: FuelType) =>
    rules.find(rule => rule.country === country && rule.fuelType === fuelType) ?? null, [rules]);

  useEffect(() => {
    if (!hydrated || !data || !rules.length) return;
    let active = true;
    checkPriceAlertsAsync(data, t).then(result => {
      if (active && result.triggered.length) setRules(result.next);
    }).catch(() => {});
    return () => { active = false; };
  }, [data, hydrated, rules, t]);

  return { rules, hydrated, backgroundAvailable, upsertRule, removeRule, getRule };
}
