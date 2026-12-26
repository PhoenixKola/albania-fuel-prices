import { useCallback, useMemo } from "react";

import { useApp } from "../context/AppContext";
import { getFuelPrice } from "../utils/fuel";
import { getCurrencyForCountry } from "../utils/currency";
import { formatTripCost } from "../utils/journey";
import { hasRate } from "../utils/money";
import { laneNotice, rankableEurope, separateReference, type LaneNotice } from "../utils/ranking";
export type { LaneNotice } from "../utils/ranking";
import { getFlagForCountry } from "../utils/countryFlag";
import { getWeeklyDeltaEur } from "./useTrends";
import { formatAmount, formatSignedAmount } from "./useHomeMarket";

export type CompareLane = {
  country: string;
  flag: string;
  eur: number | null;
  /** Price in the comparison currency (EUR, or the home currency in local mode). */
  primary: string | null;
  /** Price in the market's own currency when that differs from the comparison currency. */
  secondary: string | null;
  /** The market uses another currency but no FX rate is available for it. */
  secondaryMissing: boolean;
  europeRank: number | null;
  gapEur: number | null;
  /** 0 = cheapest selected, 1 = dearest selected. */
  position: number | null;
  isCheapest: boolean;
  isDearest: boolean;
  comparable: boolean;
  weekEur: number | null;
  /** Why a priced market is listed apart from the EU weekly averages, with its own date. */
  notice: LaneNotice | null;
};


/** Everything Compare shows, derived once per data/fuel/selection/currency change. */
export function useCompareModel() {
  const { data, fuelType, compareCountries, maxCompare, trends, fxRates, effectiveCurrencyMode, currency } = useApp();
  const mode = effectiveCurrencyMode;
  const primaryCurrency = mode === "local" ? currency : "EUR";

  const fmt = useCallback((eur: number | null) => formatAmount(eur, mode, currency, fxRates), [mode, currency, fxRates]);
  const fmtTotal = useCallback((eur: number) => formatTripCost(eur, mode, currency, fxRates), [mode, currency, fxRates]);
  const fmtSigned = useCallback((eur: number) => formatSignedAmount(eur, mode, currency, fxRates), [mode, currency, fxRates]);

  // Saved selections beyond the current allowance (an unlock that expired) stay stored but hidden.
  const visible = useMemo(() => compareCountries.slice(0, maxCompare), [compareCountries, maxCompare]);
  const hidden = useMemo(() => compareCountries.slice(maxCompare), [compareCountries, maxCompare]);

  const europe = useMemo(() => {
    const rows = rankableEurope(data?.countries ?? [], fuelType).sort((a, b) => a.eur - b.eur);
    return { total: rows.length, rank: new Map(rows.map((r, i) => [r.country, i + 1])) };
  }, [data, fuelType]);

  const lanes = useMemo(() => {
    const byName = new Map((data?.countries ?? []).map((c) => [c.country, c]));
    const raw = visible.map((country) => {
      const row = byName.get(country);
      const v = getFuelPrice(row, fuelType);
      return { country, eur: typeof v === "number" && Number.isFinite(v) ? v : null, comparable: !!row && !separateReference(row), notice: laneNotice(row) };
    });
    const priced = raw.filter((r): r is typeof r & { eur: number } => r.eur != null && r.comparable);
    const min = priced.length ? Math.min(...priced.map((r) => r.eur)) : null;
    const max = priced.length ? Math.max(...priced.map((r) => r.eur)) : null;
    const span = min != null && max != null ? max - min : 0;
    const distinct = priced.length >= 2 && span > 0.0005;

    const out: CompareLane[] = raw.map(({ country, eur, comparable, notice }) => {
      const marketCurrency = getCurrencyForCountry(country);
      const differs = marketCurrency !== primaryCurrency;
      const canConvert = marketCurrency === "EUR" || hasRate(marketCurrency, fxRates);
      const secondary =
        eur == null || !differs || !canConvert
          ? null
          : formatAmount(eur, marketCurrency === "EUR" ? "eur" : "local", marketCurrency, fxRates);
      const gap = comparable && eur != null && min != null ? eur - min : null;
      return {
        country,
        flag: getFlagForCountry(country),
        eur,
        primary: eur == null ? null : fmt(eur),
        secondary,
        secondaryMissing: eur != null && differs && !canConvert,
        europeRank: europe.rank.get(country) ?? null,
        gapEur: gap,
        position: gap == null ? null : span > 0 ? gap / span : 0,
        isCheapest: distinct && gap != null && gap < 0.0005,
        isDearest: comparable && distinct && eur != null && max != null && max - eur < 0.0005,
        comparable,
        weekEur: comparable ? getWeeklyDeltaEur(trends, country, fuelType) : null,
        notice,
      };
    });

    // Priced markets ordered cheapest first; unreported ones keep their place at the end.
    return [...out.filter(l => l.comparable && l.eur != null).sort((a, b) => a.eur! - b.eur!), ...out.filter(l => !l.comparable || l.eur == null)];
  }, [data, visible, fuelType, primaryCurrency, fxRates, fmt, europe, trends]);

  const priced = lanes.filter(l => l.comparable && l.eur != null);
  const cheapest = priced[0] ?? null;
  const dearest = priced.length ? priced[priced.length - 1] : null;
  const spreadEur = cheapest && dearest ? (dearest.eur as number) - (cheapest.eur as number) : null;

  const noticeCount = lanes.filter(l => !l.comparable && l.eur != null).length;
  return { lanes, visible, hidden, cheapest, dearest, spreadEur, pricedCount: priced.length, noticeCount, europeTotal: europe.total, fmt, fmtTotal, fmtSigned };
}
