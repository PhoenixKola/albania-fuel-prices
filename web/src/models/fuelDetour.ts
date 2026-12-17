import { isValidSourceDate, type Comparison } from "./countryComparison";
import { resolveRegionalPrice } from "../config/regionalNotices";
import { userPrice } from "../utils/trip";
import type { FuelType, LatestEurope } from "./fuel";

export const detourMarkets = ["Albania", "Greece", "Kosovo", "Italy", "Croatia"] as const;
export type DetourInput = {
  homePrice?: string;
  alternatePrice?: string;
  home: typeof detourMarkets[number];
  alternate: typeof detourMarkets[number];
  fuel: FuelType;
  litres: number;
  extraKm: number;
  consumption: number;
};

export const DEFAULT_DETOUR: DetourInput = {
  home: "Albania", alternate: "Greece", fuel: "diesel",
  litres: 50, extraKm: 10, consumption: 7,
};

export type DetourResult = {
  comparison: Comparison;
  extraLitres: number;
  extraFuelCost: number;
  grossDifference: number;
  netDifference: number;
};

export function validDetourInput(input: DetourInput): boolean {
  const countries = [input.home, input.alternate];
  return countries.every(country => detourMarkets.includes(country))
    && [input.homePrice, input.alternatePrice].every(price => !price || userPrice(price) !== null)
    && input.home !== input.alternate && ["gasoline95", "diesel", "lpg"].includes(input.fuel)
    && Number.isFinite(input.litres) && input.litres > 0 && input.litres <= 200
    && Number.isFinite(input.extraKm) && input.extraKm >= 0 && input.extraKm <= 1000
    && Number.isFinite(input.consumption) && input.consumption > 0 && input.consumption <= 50;
}

export function detourPrice(country: DetourInput["home"], fuel: FuelType, manual: string | undefined,
  data: LatestEurope | null, now: Date, allPerEur: number | null) {
  if (manual) {
    const eur = userPrice(manual);
    return eur === null ? null : { eur, date: null, regional: null, manual: true };
  }
  const row = data?.countries.find(item => item.country === country);
  const value = row?.[`${fuel}_eur`];
  if (row && row.provenance !== "unavailable" && typeof value === "number" && value >= 0.1 && value <= 10 && isValidSourceDate(data?.as_of, now)) {
    const date = row.source_as_of ?? (row.provenance ? null : data.as_of);
    return { eur: value, date: isValidSourceDate(date, now) ? date : null, regional: null, manual: false };
  }
  const regional = resolveRegionalPrice(country, fuel, allPerEur, now.getTime());
  // Never compare unspecified petrol or gas to a specific grade.
  return regional?.fuel === fuel ? { eur: regional.eur, date: regional.notice.date, regional, manual: false } : null;
}

/** Positive net means the alternate market is cheaper after extra-driving fuel. */
export function calculateFuelDetour(input: DetourInput, data: LatestEurope | null, now = new Date(), allPerEur: number | null = null): DetourResult | null {
  if (!validDetourInput(input)) return null;
  const a = detourPrice(input.home, input.fuel, input.homePrice, data, now, allPerEur);
  const b = detourPrice(input.alternate, input.fuel, input.alternatePrice, data, now, allPerEur);
  if (!a || !b) return null;
  const differencePerLitre = Number((a.eur - b.eur).toFixed(12));
  const comparison: Comparison = {
    countryA: input.home, countryB: input.alternate, litres: input.litres, fuel: input.fuel,
    priceA: a.eur, priceB: b.eur, sourceDateA: a.date, sourceDateB: b.date,
    differencePerLitre, differenceForTank: differencePerLitre * input.litres,
    direction: differencePerLitre > 0 ? "a-higher" : differencePerLitre < 0 ? "a-lower" : "equal",
    provisional: !a.manual && !b.manual && (!a.date || !b.date || a.date !== b.date),
    stale: [a,b].some(p => !p.manual && (!p.date || Math.floor((now.getTime() - Date.parse(p.date)) / 86400000) > 3)),
  };
  const extraLitres = input.extraKm * input.consumption / 100;
  const extraFuelCost = extraLitres * comparison.priceA;
  const grossDifference = comparison.differencePerLitre * input.litres;
  return { comparison, extraLitres, extraFuelCost, grossDifference, netDifference: grossDifference - extraFuelCost };
}

export function parseDetourSearch(search: string): { input: DetourInput; invalid: boolean } {
  const params = new URLSearchParams(search);
  if ([...params.keys()].length === 0) return { input: DEFAULT_DETOUR, invalid: false };
  const input = {
    home: params.get("home") ?? DEFAULT_DETOUR.home,
    alternate: params.get("alternate") ?? DEFAULT_DETOUR.alternate,
    fuel: params.get("fuel") ?? DEFAULT_DETOUR.fuel,
    ...(params.has("homePrice") ? { homePrice: params.get("homePrice") } : {}),
    ...(params.has("alternatePrice") ? { alternatePrice: params.get("alternatePrice") } : {}),
    litres: Number(params.get("litres")),
    extraKm: Number(params.get("extraKm")),
    consumption: Number(params.get("consumption")),
  } as DetourInput;
  return validDetourInput(input) ? { input, invalid: false } : { input: DEFAULT_DETOUR, invalid: true };
}

export function detourSearch(input: DetourInput): string {
  if (!validDetourInput(input)) return "";
  return `?${new URLSearchParams({ home: input.home, alternate: input.alternate, fuel: input.fuel,
    ...(input.homePrice ? { homePrice: input.homePrice } : {}),
    ...(input.alternatePrice ? { alternatePrice: input.alternatePrice } : {}),
    litres: String(input.litres), extraKm: String(input.extraKm), consumption: String(input.consumption) })}`;
}
