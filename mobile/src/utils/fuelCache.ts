import type { LatestEurope } from "../types/fuel";
import { validFuelPayload } from "./validateFuel";
import { isRegionalFuel } from "./regionalFuel";

export type FuelCacheEntry = { savedAtUtc: string; data: LatestEurope };
export const MAX_FUEL_BYTES = 256 * 1024;

export function readFuelCache(raw: string | null): FuelCacheEntry | null {
  if (!raw || raw.length > MAX_FUEL_BYTES) return null;
  try {
    const entry = JSON.parse(raw);
    return typeof entry?.savedAtUtc === "string" && Number.isFinite(Date.parse(entry.savedAtUtc)) && validFuelPayload(entry.data)
      ? entry : null;
  } catch {
    return null;
  }
}

export function previousFuelPublication(current: LatestEurope | null, previous: LatestEurope | null) {
  return current && previous && current.source === previous.source && previous.as_of < current.as_of ? previous : null;
}

export function acceptFuelRefresh(next: LatestEurope, current: LatestEurope | null, previous: LatestEurope | null) {
  if (current && next.as_of < current.as_of) return null;
  if (current && current.source === next.source) {
    const incoming = new Map(next.countries.map(row => [row.country, row]));
    for (const row of current.countries.filter(isRegionalFuel)) {
      const update = incoming.get(row.country);
      if (!update && row.source_as_of) incoming.set(row.country, { ...row, provenance: "historical-fallback" });
      else if (update && (row.source_as_of ?? "") > (update.source_as_of ?? "")) incoming.set(row.country, row);
      else if (update && row.regional_notice && !update.regional_notice && row.source_as_of === update.source_as_of) incoming.set(row.country, row);
    }
    next = { ...next, countries: [...incoming.values()].sort((a, b) => a.country.localeCompare(b.country)) };
  }
  return { current: next, previous: previousFuelPublication(next, current) ?? previousFuelPublication(next, previous) };
}
