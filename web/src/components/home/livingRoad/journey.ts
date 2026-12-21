import type { Lang } from "../../../models/i18n";
import type { Currency } from "../../../models/currency";
import type { FxRates } from "../../../utils/currency";
import { convertEur, getCurrencyForCountry } from "../../../utils/currency";
import { formatMoneyALL, formatMoneyEUR } from "../../../utils/format";
import { formatMoney } from "../../../utils/money";

export const JOURNEY_KM_LIMIT = 10000;
export const JOURNEY_CONSUMPTION_LIMIT = 100;

export type JourneyEstimate =
  | { status: "ok"; litres: number; costEur: number }
  | { status: "invalid"; litres: null; costEur: null }
  | { status: "noPrice"; litres: number; costEur: null };

function inRange(value: number, max: number) {
  return Number.isFinite(value) && value > 0 && value <= max;
}

/** Same bounds as the full trip calculator: litres = km × L/100km ÷ 100, cost = litres × price. */
export function estimateJourney(km: number, consumption: number, priceEur: number | null): JourneyEstimate {
  if (!inRange(km, JOURNEY_KM_LIMIT) || !inRange(consumption, JOURNEY_CONSUMPTION_LIMIT)) {
    return { status: "invalid", litres: null, costEur: null };
  }
  const litres = (km * consumption) / 100;
  if (priceEur == null || !Number.isFinite(priceEur) || priceEur <= 0) return { status: "noPrice", litres, costEur: null };
  return { status: "ok", litres, costEur: litres * priceEur };
}

/**
 * Formats a journey cost with the homepage's existing money rules: EUR as in the
 * quick calculator, Albanian lek with the user's ALL rate, and other local
 * currencies with the live FX table (falling back to EUR when no rate exists).
 */
export function formatJourneyCost(country: string, costEur: number | null, currency: Currency, rates: FxRates | null, allPerEur: number, lang: Lang = "en") {
  if (costEur == null) return "—";
  if (currency === "local") {
    const local = getCurrencyForCountry(country);
    if (local === "ALL" && Number.isFinite(allPerEur) && allPerEur > 0) return formatMoneyALL(costEur * allPerEur, lang);
    if (local !== "EUR" && local !== "ALL") {
      const converted = convertEur(costEur, local, rates);
      if (converted != null) return formatMoney(converted, local, lang);
    }
  }
  return formatMoneyEUR(costEur, lang);
}
