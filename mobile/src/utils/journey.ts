import type { FuelType } from "../types/fuel";
import { convertEur, type FxRates } from "./currency";
import { formatMoney } from "./money";

export const JOURNEY_KM_LIMIT = 10000;
export const JOURNEY_CONSUMPTION_LIMIT = 100;

export type JourneyEstimate =
  | { status: "ok"; litres: number; costEur: number }
  | { status: "invalid"; litres: null; costEur: null }
  | { status: "noPrice"; litres: number; costEur: null };

function inRange(value: number, max: number) {
  return Number.isFinite(value) && value > 0 && value <= max;
}

/** Same bounds as the website's trip calculator: litres = km × L/100km ÷ 100, cost = litres × price. */
export function estimateJourney(km: number, consumption: number, priceEur: number | null): JourneyEstimate {
  if (!inRange(km, JOURNEY_KM_LIMIT) || !inRange(consumption, JOURNEY_CONSUMPTION_LIMIT)) {
    return { status: "invalid", litres: null, costEur: null };
  }
  const litres = (km * consumption) / 100;
  if (priceEur == null || !Number.isFinite(priceEur) || priceEur <= 0) return { status: "noPrice", litres, costEur: null };
  return { status: "ok", litres, costEur: litres * priceEur };
}

/** A trip total in the display currency: cents for EUR-like currencies, whole units for lek, forint, dinar… */
export function formatTripCost(costEur: number | null, mode: "eur" | "local", currency: string, rates: FxRates | null) {
  if (costEur == null || !Number.isFinite(costEur)) return "—";
  if (mode === "local" && currency !== "EUR") {
    const local = convertEur(costEur, currency, rates);
    if (local != null) {
      const rate = rates?.[currency] ?? 1;
      if (rate < 20) return formatMoney(local, currency);
      try {
        return new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 0 }).format(local);
      } catch {
        return `${Math.round(local)} ${currency}`;
      }
    }
  }
  return formatMoney(costEur, "EUR");
}

/** Accepts "12", "6.5" or "6,5"; anything else is not a number yet. */
export function parseTripNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+(?:[.,]\d+)?$/.test(trimmed)) return null;
  const n = Number(trimmed.replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

/** Deep link into the website's multi-stop calculator, in the format its `tripSearch` writes. */
export function webTripUrl(country: string, km: number, consumption: number, fuel: FuelType) {
  const trip = JSON.stringify({
    v: 1,
    legs: [{ country, km: String(Math.round(km * 10) / 10) }],
    consumption: String(Math.round(consumption * 10) / 10),
    fuel,
    roundTrip: false,
  });
  return `https://karburantisot.com/trip-cost-calculator?trip=${encodeURIComponent(trip)}`;
}
