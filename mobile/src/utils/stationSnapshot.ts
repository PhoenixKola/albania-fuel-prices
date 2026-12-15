import opening_hours from "opening_hours";
import tzlookup from "tz-lookup";
import type { Station } from "../hooks/useNearbyStations";
import { haversineKm } from "./geo";

type Center = { lat: number; lon: number };
const DAY_MS = 24 * 60 * 60 * 1000;

export function is24Hours(openingHours?: string) {
  if (!openingHours) return false;
  const normalized = openingHours.trim().toLowerCase();
  return normalized === "24/7" || normalized === "00:00-24:00" || normalized === "mo-su 00:00-24:00";
}

export function stationTimeZone({ lat, lon }: Center) {
  try { return tzlookup(lat, lon); } catch { return undefined; }
}
const clockFormatters = new Map<string, Intl.DateTimeFormat>();
function stationWallClock(now: Date, zone: string) {
  let formatter = clockFormatters.get(zone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-GB", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    clockFormatters.set(zone, formatter);
  }
  const parts = new Map(formatter.formatToParts(now).map(part => [part.type, Number(part.value)]));
  const [year, month, day, hour, minute] = (["year", "month", "day", "hour", "minute"] as const).map(key => parts.get(key)!);
  // opening_hours takes a Date in the device zone. Supply the station's wall clock.
  const projected = new Date(year, month - 1, day, hour, minute);
  if (projected.getHours() !== hour || projected.getMinutes() !== minute) throw new Error("Unrepresentable wall clock");
  return projected;
}

export function readHours(openingHours: string | undefined, now: Date, zone?: string) {
  if (!openingHours) return { isOpenNow: null, hoursChangeLocal: null };
  if (is24Hours(openingHours)) return { isOpenNow: true, hoursChangeLocal: null };
  try {
    if (!zone) return { isOpenNow: null, hoursChangeLocal: null };
    const local = stationWallClock(now, zone);
    const oh = new opening_hours(openingHours, null);
    if (oh.getUnknown(local)) return { isOpenNow: null, hoursChangeLocal: null };
    const next = oh.getNextChange(local, new Date(local.getTime() + DAY_MS));
    const hoursChangeLocal = next ? `${String(next.getHours()).padStart(2, "0")}:${String(next.getMinutes()).padStart(2, "0")}` : null;
    return { isOpenNow: oh.getState(local), hoursChangeLocal };
  } catch {
    return { isOpenNow: null, hoursChangeLocal: null };
  }
}

export function parseStationSnapshot(json: unknown, center: Center, now = new Date(), radiusM = Infinity): Station[] {
  if (!json || typeof json !== "object" || !Array.isArray((json as { elements?: unknown }).elements)) {
    throw new Error("invalid-response");
  }
  const elements = (json as { elements: unknown[] }).elements;
  const parsed = new Map<string, Station>();
  for (const value of elements) {
    if (!value || typeof value !== "object") continue;
    const el = value as { type?: unknown; id?: unknown; lat?: unknown; lon?: unknown; center?: { lat?: unknown; lon?: unknown }; tags?: Record<string, unknown> };
    const lat = typeof el.lat === "number" ? el.lat : el.center?.lat;
    const lon = typeof el.lon === "number" ? el.lon : el.center?.lon;
    if (typeof lat !== "number" || typeof lon !== "number" || !Number.isFinite(lat) || !Number.isFinite(lon) ||
        Math.abs(lat) > 90 || Math.abs(lon) > 180 || (el.type !== "node" && el.type !== "way") ||
        (typeof el.id !== "number" && typeof el.id !== "string")) continue;
    const tags = el.tags ?? {};
    const brand = typeof tags.brand === "string" ? tags.brand.trim() || undefined : undefined;
    const name = typeof tags.name === "string" && tags.name.trim() ? tags.name.trim() : brand ?? "";
    const openingHours = typeof tags.opening_hours === "string" ? tags.opening_hours : undefined;
    const id = `${el.type}:${el.id}`;
    const distanceKm = haversineKm(center, { lat, lon });
    if (distanceKm * 1000 > radiusM || parsed.has(id)) continue;
    const timeZone = stationTimeZone({ lat, lon });
    parsed.set(id, { id, name, brand, lat, lon, distanceKm, openingHours, timeZone,
      isOpen24Hours: is24Hours(openingHours), ...readHours(openingHours, now, timeZone) });
  }
  return [...parsed.values()].sort((a, b) => a.distanceKm - b.distanceKm);
}
