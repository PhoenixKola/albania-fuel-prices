import type { CountryPrices, FuelType, LatestEurope } from "./fuel";
import { getEurPrice } from "../utils/fuel";
import { isEuropeanCountry } from "../utils/regions";
import { isUnverifiedMarket } from "./marketDate";

export type RankedMarket = { country: string; price: number };

/** Only currently verified readings are compared; carried-forward values would rank an old price against today's. */
export function rankableMarkets(data: LatestEurope | null | undefined, fuel: FuelType, region: "europe" | "global" = "europe"): RankedMarket[] {
  return (data?.countries ?? [])
    .filter((row) => !isUnverifiedMarket(row) && isEuropeanCountry(row.country) === (region === "europe"))
    .map((row) => ({ country: row.country, price: getEurPrice(row, fuel) }))
    .filter((item): item is RankedMarket => typeof item.price === "number" && Number.isFinite(item.price))
    .sort((a, b) => a.price - b.price);
}

export function excludedMarkets(data: LatestEurope | null | undefined, fuel: FuelType): string[] {
  return (data?.countries ?? [])
    .filter((row) => isUnverifiedMarket(row) && typeof getEurPrice(row, fuel) === "number")
    .map((row) => row.country);
}

export function marketAverage(markets: RankedMarket[]): number | null {
  return markets.length ? markets.reduce((sum, item) => sum + item.price, 0) / markets.length : null;
}

export function europeRank(markets: RankedMarket[], row: CountryPrices | null | undefined, fuel: FuelType): number | null {
  const price = getEurPrice(row ?? null, fuel);
  if (price == null || !row || isUnverifiedMarket(row) || !isEuropeanCountry(row.country)) return null;
  return markets.filter((item) => item.price < price).length + 1;
}
