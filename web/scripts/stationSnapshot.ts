import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { stationManifestIsValid, stationTileIsValid, type Manifest, type PricedStation } from "../../shared/stationPrices";

export const MAX_SNAPSHOT_AGE_MS = 72 * 3_600_000;
export const REUSE_SNAPSHOT_MS = 3 * 3_600_000;
const MAX_TILE_BYTES = 800_000;
const VERSION_DIR = /^[a-f0-9]{64}$/;
const ROOT_FILES = new Set(["latest.json", "previous.json", "status.json"]);

export type Snapshot = { manifest: Manifest; latestObservedAt: string | null };
export type StationState = "fresh" | "reused" | "degraded" | "unavailable" | "disabled";
export type StationStatus = {
  schema: "karburanti.station-status.v1"; country: "FR"; state: StationState;
  lastAttemptAt: string | null; lastAttemptOk: boolean | null; lastError: string | null;
  checkedAt: string | null; latestObservedAt: string | null; version: string | null; previousVersion: string | null;
};

const iso = (value: unknown) => value === null || (typeof value === "string" && Number.isFinite(Date.parse(value)) && /Z$/.test(value));

/** Re-validates a pointer and every tile it references, including the content hash. */
export function readSnapshot(root: string, pointer = "latest.json"): Snapshot {
  const manifest: unknown = JSON.parse(readFileSync(resolve(root, pointer), "utf8"));
  if (!stationManifestIsValid(manifest)) throw new Error(`France station ${pointer} is invalid.`);
  let latestObservedAt: string | null = null;
  const files = [...manifest.cells].sort((a, b) => a.localeCompare(b)).map((key) => {
    const file = resolve(root, manifest.version, `${key}.json`);
    if (statSync(file).size > MAX_TILE_BYTES) throw new Error(`France station tile ${key} is too large.`);
    const body = readFileSync(file, "utf8");
    const rows: unknown = JSON.parse(body);
    if (!stationTileIsValid(rows, key)) throw new Error(`France station tile ${key} is invalid.`);
    for (const station of rows as PricedStation[]) for (const p of station.prices) if (!latestObservedAt || p.observedAt > latestObservedAt) latestObservedAt = p.observedAt;
    return [key, body] as const;
  });
  if (createHash("sha256").update(JSON.stringify(files)).digest("hex") !== manifest.version) throw new Error(`France station tiles do not match the ${pointer} version.`);
  return { manifest, latestObservedAt };
}

export function readStatus(root: string): StationStatus | null {
  try {
    const s = JSON.parse(readFileSync(resolve(root, "status.json"), "utf8")) as StationStatus;
    const states: StationState[] = ["fresh", "reused", "degraded", "unavailable", "disabled"];
    if (s.schema !== "karburanti.station-status.v1" || s.country !== "FR" || !states.includes(s.state)) return null;
    if (![s.lastAttemptAt, s.checkedAt, s.latestObservedAt].every(iso)) return null;
    if (s.lastError !== null && (typeof s.lastError !== "string" || s.lastError.length > 300)) return null;
    return s;
  } catch {
    return null;
  }
}

/** Only the pointer files, status and the version directories the pointers name may be published. */
export function assertOnlyReferenced(root: string, versions: string[]) {
  for (const entry of readdirSync(root)) {
    if (ROOT_FILES.has(entry)) continue;
    if (!VERSION_DIR.test(entry) || !versions.includes(entry)) throw new Error(`Unexpected France station entry: ${entry}`);
  }
  for (const version of versions) {
    const manifest = [resolve(root, "latest.json"), resolve(root, "previous.json")].map((p) => existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) as Manifest : null).find((m) => m?.version === version);
    const allowed = new Set(manifest?.cells.map((c) => `${c}.json`));
    for (const file of readdirSync(resolve(root, version))) if (!allowed.has(file)) throw new Error(`Unexpected France station tile: ${version}/${file}`);
  }
}

function tryRead(root: string | null, pointer: string, now: number, log: string[]): Snapshot | null {
  if (!root || !existsSync(resolve(root, pointer))) return null;
  try {
    const snap = readSnapshot(root, pointer);
    const age = now - Date.parse(snap.manifest.checkedAt);
    if (age < 0) throw new Error(`France station ${pointer} is future-dated.`);
    return snap;
  } catch (error) {
    log.push(`Rejected ${pointer} from ${root}: ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
}

const shortError = (error: unknown) => (error instanceof Error ? error.message : String(error)).replace(/\s+/g, " ").slice(0, 300);

/**
 * Chooses what to publish from a restored last-known-good snapshot and an optional fresh fetch,
 * then writes current + previous version, pointers and status into `out` atomically.
 */
export function prepareStationSnapshot(opts: {
  restored: string | null; staged: string | null; fetchError: unknown; attempted: boolean;
  out: string; now: number; disabled: boolean;
}): { status: StationStatus; pilot: boolean; log: string[] } {
  const { restored, staged, fetchError, attempted, out, now, disabled } = opts;
  const log: string[] = [];
  const previousStatus = restored ? readStatus(restored) : null;
  const lastGood = tryRead(restored, "latest.json", now, log);
  const lastPrevious = tryRead(restored, "previous.json", now, log);
  const fetched = attempted && !fetchError ? tryRead(staged, "latest.json", now, log) : null;
  const attemptOk = attempted ? fetched !== null : null;
  const lastError = attempted ? (fetched ? null : shortError(fetchError ?? log.at(-1) ?? "fetch produced no valid snapshot")) : previousStatus?.lastError ?? null;

  const current = fetched ?? lastGood;
  const currentRoot = fetched ? staged! : restored;
  let previous: Snapshot | null = null;
  let previousRoot: string | null = null;
  if (fetched && lastGood && lastGood.manifest.version !== fetched.manifest.version) { previous = lastGood; previousRoot = restored; }
  else if (lastPrevious && lastPrevious.manifest.version !== current?.manifest.version) { previous = lastPrevious; previousRoot = restored; }

  const fresh = current !== null && now - Date.parse(current.manifest.checkedAt) <= MAX_SNAPSHOT_AGE_MS;
  const state: StationState = disabled ? "disabled" : !fresh ? "unavailable" : fetched ? "fresh" : attempted || previousStatus?.lastAttemptOk === false ? "degraded" : "reused";
  const status: StationStatus = {
    schema: "karburanti.station-status.v1", country: "FR", state,
    lastAttemptAt: attempted ? new Date(now).toISOString() : previousStatus?.lastAttemptAt ?? null,
    lastAttemptOk: attempted ? attemptOk : previousStatus?.lastAttemptOk ?? null,
    lastError,
    checkedAt: fresh ? current!.manifest.checkedAt : null,
    latestObservedAt: fresh ? current!.latestObservedAt : null,
    version: fresh ? current!.manifest.version : null,
    previousVersion: fresh && previous ? previous.manifest.version : null,
  };

  const tmp = `${out}.tmp-${process.pid}`;
  rmSync(tmp, { recursive: true, force: true });
  const pilot = fresh && !disabled;
  if (pilot) {
    mkdirSync(tmp, { recursive: true });
    cpSync(resolve(currentRoot!, current!.manifest.version), resolve(tmp, current!.manifest.version), { recursive: true });
    writeFileSync(resolve(tmp, "latest.json"), JSON.stringify(current!.manifest));
    if (previous) {
      cpSync(resolve(previousRoot!, previous.manifest.version), resolve(tmp, previous.manifest.version), { recursive: true });
      writeFileSync(resolve(tmp, "previous.json"), JSON.stringify(previous.manifest));
    }
    writeFileSync(resolve(tmp, "status.json"), JSON.stringify(status));
    assertOnlyReferenced(tmp, [current!.manifest.version, ...(previous ? [previous.manifest.version] : [])]);
  }
  rmSync(out, { recursive: true, force: true });
  if (pilot) renameSync(tmp, out);
  if (fresh) {
    log.push(`Publishing ${current!.manifest.version.slice(0, 12)} checked ${current!.manifest.checkedAt} (${current!.manifest.cells.length} tiles)${previous ? `, retaining ${previous.manifest.version.slice(0, 12)}` : ""}.`);
  }
  return { status, pilot, log };
}
