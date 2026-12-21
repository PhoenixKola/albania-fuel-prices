import { OVERPASS_URL } from "../constants/urls";
import albaniaRing from "../data/albaniaBoundary.json";
import { haversineKm } from "./geo";

type Center = { lat: number; lon: number };
export type StationSource = "snapshot" | "global";
export type AlbaniaArea = "inside" | "border" | "outside";

const OVERPASS_PUBLIC_URL = "https://overpass.private.coffee/api/interpreter";
const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
/** The boundary is a coarse 1:50m outline: the coast at Durrës, Shëngjin or Vlorë can fall just outside it. */
const BORDER_BUFFER_KM = 25;
const CLIENT_ID = "KarburantiSot/1.4 (+https://karburantisot.com)";

/** Natural Earth 1:50m boundary via world-atlas (public-domain geography). */
export function inAlbaniaSnapshotArea(center: Center) {
  let inside = false;
  for (let i = 0, j = albaniaRing.length - 1; i < albaniaRing.length; j = i++) {
    const [x1, y1] = albaniaRing[i];
    const [x2, y2] = albaniaRing[j];
    if ((y1 > center.lat) !== (y2 > center.lat) && center.lon < ((x2 - x1) * (center.lat - y1)) / (y2 - y1) + x1) inside = !inside;
  }
  return inside;
}

function distanceToBoundaryKm(center: Center) {
  const kx = 111.32 * Math.cos((center.lat * Math.PI) / 180);
  const ky = 110.57;
  let best = Infinity;
  for (let i = 0, j = albaniaRing.length - 1; i < albaniaRing.length; j = i++) {
    const ax = (albaniaRing[j][0] - center.lon) * kx;
    const ay = (albaniaRing[j][1] - center.lat) * ky;
    const bx = (albaniaRing[i][0] - center.lon) * kx;
    const by = (albaniaRing[i][1] - center.lat) * ky;
    const dx = bx - ax;
    const dy = by - ay;
    const len = dx * dx + dy * dy;
    const t = len > 0 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len)) : 0;
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return best;
}

export function albaniaArea(center: Center): AlbaniaArea {
  if (inAlbaniaSnapshotArea(center)) return "inside";
  return distanceToBoundaryKm(center) <= BORDER_BUFFER_KM ? "border" : "outside";
}

type Elements = { elements: unknown[] };

function asElements(json: unknown): Elements | null {
  const body = json as { elements?: unknown; remark?: unknown; error?: unknown } | null;
  return body && !body.remark && !body.error && Array.isArray(body.elements) ? (body as Elements) : null;
}

/** Nominatim's amenity search, reshaped into the Overpass element format the parser already reads. */
export function nominatimToElements(json: unknown, center: Center, radiusM: number): Elements | null {
  if (!Array.isArray(json)) return null;
  const elements: unknown[] = [];
  for (const value of json) {
    if (!value || typeof value !== "object") continue;
    const row = value as { osm_type?: unknown; osm_id?: unknown; lat?: unknown; lon?: unknown; name?: unknown; extratags?: Record<string, unknown> | null };
    const lat = Number(row.lat);
    const lon = Number(row.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || (typeof row.osm_id !== "number" && typeof row.osm_id !== "string")) continue;
    if (haversineKm(center, { lat, lon }) * 1000 > radiusM) continue;
    const extra = row.extratags ?? {};
    const tags: Record<string, string> = { amenity: "fuel" };
    if (typeof row.name === "string" && row.name.trim()) tags.name = row.name.trim();
    if (typeof extra.brand === "string") tags.brand = extra.brand;
    if (typeof extra.opening_hours === "string") tags.opening_hours = extra.opening_hours;
    elements.push({ type: row.osm_type === "node" ? "node" : "way", id: row.osm_id, lat, lon, tags });
  }
  return { elements };
}

type Attempt = {
  url: string;
  timeoutMs: number;
  source: StationSource;
  /** An empty answer is final only where this provider is authoritative. */
  emptyIsFinal: boolean;
  headers?: Record<string, string>;
  read: (json: unknown) => Elements | null;
};

function attemptsFor(center: Center, radiusM: number, area: AlbaniaArea): Attempt[] {
  const { lat, lon } = center;
  const attempts: Attempt[] = [];
  if (area !== "outside") {
    attempts.push({
      url: `${OVERPASS_URL}?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&radiusM=${encodeURIComponent(radiusM)}`,
      timeoutMs: 10_000,
      source: "snapshot",
      emptyIsFinal: area === "inside",
      read: asElements,
    });
  }
  const query = `[out:json][timeout:15];(node["amenity"="fuel"](around:${radiusM},${lat},${lon});way["amenity"="fuel"](around:${radiusM},${lat},${lon}););out center;`;
  attempts.push({ url: `${OVERPASS_PUBLIC_URL}?data=${encodeURIComponent(query)}`, timeoutMs: 7_000, source: "global", emptyIsFinal: true, read: asElements });
  const dLat = radiusM / 111_320;
  const dLon = radiusM / (111_320 * Math.max(0.1, Math.cos((lat * Math.PI) / 180)));
  const viewbox = [lon - dLon, lat + dLat, lon + dLon, lat - dLat].map((v) => v.toFixed(5)).join(",");
  attempts.push({
    url: `${NOMINATIM_URL}?amenity=fuel&format=jsonv2&extratags=1&limit=40&bounded=1&viewbox=${viewbox}`,
    timeoutMs: 9_000,
    source: "global",
    emptyIsFinal: true,
    headers: { "User-Agent": CLIENT_ID, Accept: "application/json" },
    read: (json) => nominatimToElements(json, center, radiusM),
  });
  return attempts;
}

/**
 * Albania (and anywhere near its border) asks the station snapshot first; everywhere, and whenever
 * the snapshot is unreachable, the public OpenStreetMap lookups follow in turn. Only when every
 * provider fails does the caller see an error.
 */
export async function requestStations(
  center: Center,
  radiusM: number,
  signal: AbortSignal,
  fetcher: typeof fetch = fetch,
  knownAlbanianPlace = false,
): Promise<{ json: unknown; source: StationSource; datasetDate: string | null }> {
  const area = knownAlbanianPlace ? "inside" : albaniaArea(center);
  let lastError: unknown;
  let emptyFallback: { json: unknown; source: StationSource; datasetDate: string | null } | null = null;
  for (const attempt of attemptsFor(center, radiusM, area)) {
    if (signal.aborted) throw new Error("aborted");
    const controller = new AbortController();
    const abort = () => controller.abort();
    signal.addEventListener("abort", abort, { once: true });
    const timeout = setTimeout(abort, attempt.timeoutMs);
    try {
      const response = await fetcher(attempt.url, { method: "GET", signal: controller.signal, headers: attempt.headers });
      if (!response.ok) throw new Error(`http-${response.status}`);
      const data = attempt.read(await response.json());
      if (!data) throw new Error("Invalid station response");
      const dated = attempt.source === "snapshot" ? response.headers?.get?.("x-fuel-dataset-date") ?? null : null;
      const datasetDate = dated && /^\d{4}-\d{2}-\d{2}$/.test(dated) ? dated : null;
      if (data.elements.length === 0 && !attempt.emptyIsFinal) {
        emptyFallback ??= { json: data, source: attempt.source, datasetDate };
        continue;
      }
      return { json: data, source: attempt.source, datasetDate };
    } catch (error) {
      lastError = error;
      if (signal.aborted) throw error;
    } finally {
      clearTimeout(timeout);
      signal.removeEventListener("abort", abort);
    }
  }
  if (emptyFallback) return emptyFallback;
  throw lastError ?? new Error("Station search unavailable");
}
