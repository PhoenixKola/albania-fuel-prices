import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { MAX_SNAPSHOT_AGE_MS, assertOnlyReferenced, readSnapshot, readStatus } from "./stationSnapshot";

export function validateStationAssets(dist: string, env: Record<string, string | undefined>, now = Date.now()) {
  const root = resolve(dist, "station-data/fr");
  const manifestPath = resolve(root, "latest.json");
  const enabled = env.VITE_FR_STATION_PILOT === "true";
  if (!enabled && env.VITE_DEPLOY_ENV === "production" && existsSync(root)) {
    throw new Error("France station assets must be omitted from uploads while the pilot is off.");
  }
  if (!existsSync(manifestPath)) {
    if (enabled || existsSync(root)) throw new Error("France station manifest is missing.");
    return 0;
  }
  const current = readSnapshot(root);
  const age = now - Date.parse(current.manifest.checkedAt);
  if (age < 0 || (enabled && age > MAX_SNAPSHOT_AGE_MS)) throw new Error("France station manifest is future-dated or older than 72 hours.");
  const versions = [current.manifest.version];
  let tiles = current.manifest.cells.length;
  if (existsSync(resolve(root, "previous.json"))) {
    const previous = readSnapshot(root, "previous.json");
    if (previous.manifest.version === current.manifest.version) throw new Error("France station previous.json repeats the current version.");
    versions.push(previous.manifest.version);
    tiles += previous.manifest.cells.length;
  }
  if (existsSync(resolve(root, "status.json"))) {
    const status = readStatus(root);
    if (!status || status.version !== current.manifest.version || status.checkedAt !== current.manifest.checkedAt) throw new Error("France station status.json does not describe the published pointer.");
  }
  assertOnlyReferenced(root, versions);
  return tiles;
}
