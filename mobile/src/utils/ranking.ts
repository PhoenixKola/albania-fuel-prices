import type { CountryPrices, FuelType } from "../types/fuel";
import { getFuelPrice } from "./fuel";
import { isEuropeanCountry } from "./regions";

/** Carried-forward or date-unverified readings are history, not this week's market; they are never ranked. */
export function isUnverifiedMarket(row: CountryPrices | null | undefined) {
  return row?.provenance === "historical-fallback" || row?.provenance === "date-unverified";
}

export function rankableEurope(countries: CountryPrices[], fuelType: FuelType) {
  return countries
    .filter((c) => isEuropeanCountry(c.country) && !isUnverifiedMarket(c))
    .map((c) => ({ country: c.country, eur: getFuelPrice(c, fuelType) }))
    .filter((r): r is { country: string; eur: number } => typeof r.eur === "number" && Number.isFinite(r.eur));
}

export function excludedFromRanking(countries: CountryPrices[], fuelType: FuelType) {
  return countries.filter((c) => isEuropeanCountry(c.country) && isUnverifiedMarket(c) && typeof getFuelPrice(c, fuelType) === "number").map((c) => c.country);
}
