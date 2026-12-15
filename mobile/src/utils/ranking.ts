import type { CountryPrices, FuelType } from "../types/fuel";
import { getFuelPrice } from "./fuel";
import { isEuropeanCountry } from "./regions";
import { isRegionalFuel } from "./regionalFuel";

/** Carried-forward or date-unverified readings are history, not this week's market; they are never ranked. */
export function isUnverifiedMarket(row: CountryPrices | null | undefined) {
  return row?.provenance === "historical-fallback" || row?.provenance === "date-unverified";
}

// Albania/Kosovo rows are dated regional notices (ceilings, station announcements), not national averages.
export function separateReference(row?: CountryPrices | null) {
  return isUnverifiedMarket(row) || isRegionalFuel(row) || Boolean(row?.source && row.source_as_of);
}

export function rankableEurope(countries: CountryPrices[], fuelType: FuelType) {
  return countries
    .filter((c) => isEuropeanCountry(c.country) && !separateReference(c))
    .map((c) => ({ country: c.country, eur: getFuelPrice(c, fuelType) }))
    .filter((r): r is { country: string; eur: number } => typeof r.eur === "number" && Number.isFinite(r.eur));
}

export function excludedFromRanking(countries: CountryPrices[], fuelType: FuelType) {
  return countries.filter((c) => isEuropeanCountry(c.country) && separateReference(c) && typeof getFuelPrice(c, fuelType) === "number").map((c) => c.country);
}
