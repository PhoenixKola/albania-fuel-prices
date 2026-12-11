import type { FuelType, LatestEurope } from "../types/fuel";
import { verifiedReference, shareNumber } from "../../../shared/priceShare";

export type WidgetSelection = { country: string; fuel: FuelType };
export function parseWidgetSelection(raw: string | null): WidgetSelection | null {
  try {
    const value = JSON.parse(raw ?? "null");
    return typeof value?.country === "string" && value.country.trim() && value.country.length <= 64 &&
      ["gasoline95", "diesel", "lpg"].includes(value.fuel) ? { country: value.country, fuel: value.fuel } : null;
  } catch { return null; }
}

export function widgetSnapshot(data: LatestEurope, selection: WidgetSelection, lang: "en" | "sq", now = Date.now()) {
  const sq = lang === "sq";
  const names = sq ? { diesel: "Naftë", gasoline95: "Benzinë 95", lpg: "LPG" } : { diesel: "Diesel", gasoline95: "Petrol 95", lpg: "LPG" };
  const ref = verifiedReference(data, selection.country, selection.fuel, now);
  const label = `${selection.country} · ${names[selection.fuel]}`;
  return ref ? { label, price: `${shareNumber(ref.amount, lang)} EUR/L`, meta: `${ref.date} · ${ref.source.slice(0,100)}`, epoch: ref.epoch } :
    { label, price: sq ? "Nuk disponohet" : "Unavailable", meta: sq ? "Pa lexim të verifikuar" : "No verified reading", epoch: 0 };
}
