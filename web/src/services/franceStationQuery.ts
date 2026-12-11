import { stationQuery, type Center, type StationSearch } from "../../../shared/stationPrices";

const MAX_AGE = 72 * 3_600_000;
const BASE = "/station-data/fr";
const query = stationQuery(BASE);

export function franceSnapshotAgeOk(checkedAt: string, now: number) {
  const age = now - Date.parse(checkedAt);
  return Number.isFinite(age) && age >= 0 && age <= MAX_AGE;
}

export async function franceStationSearch(center: Center, radius: number, signal: AbortSignal): Promise<StationSearch> {
  const status = await (async () => {
    const abort = new AbortController();
    const cancel = () => abort.abort();
    if (signal.aborted) return null;
    signal.addEventListener("abort", cancel, { once: true });
    const timer = setTimeout(cancel, 3_000);
    try {
      const response = await fetch(`${BASE}/status.json`, { signal: abort.signal });
      if (!response.ok || Number(response.headers.get("content-length")) > 8192) return null;
      const body = await response.text();
      if (body.length > 8192) return null;
      const value = JSON.parse(body);
      if (value?.schema !== "karburanti.station-status.v1" || value.country !== "FR" ||
        !["fresh", "reused", "degraded", "unavailable", "disabled"].includes(value.state)) return null;
      return value as { state: string; checkedAt: string };
    } catch { return null; }
    finally { clearTimeout(timer); signal.removeEventListener("abort", cancel); }
  })();
  if (signal.aborted || (status && (["unavailable", "disabled"].includes(status.state) || !franceSnapshotAgeOk(status.checkedAt, Date.now())))) return { status: "unavailable" };
  const result = await query(center, radius, signal);
  if (result.status !== "ok") return result;
  if (!franceSnapshotAgeOk(result.checkedAt, Date.now())) return { status: "unavailable" };
  return { ...result, cached: result.cached || !status || status.state === "degraded" || status.checkedAt !== result.checkedAt };
}
