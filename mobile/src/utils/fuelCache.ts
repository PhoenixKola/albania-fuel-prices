import type { LatestEurope } from "../types/fuel";
import { validFuelPayload } from "./validateFuel";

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
  return { current: next, previous: previousFuelPublication(next, current) ?? previousFuelPublication(next, previous) };
}
