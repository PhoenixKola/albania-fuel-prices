import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { stationManifestIsValid, stationTileIsValid } from "../../shared/stationPrices";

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
  const manifest: unknown = JSON.parse(readFileSync(manifestPath, "utf8"));
  if (!stationManifestIsValid(manifest)) throw new Error("France station manifest is invalid.");
  const age = now - Date.parse(manifest.checkedAt);
  if (age < 0 || (enabled && age > 72 * 3_600_000)) throw new Error("France station manifest is future-dated or older than 72 hours.");
  const files = [...manifest.cells].sort((a, b) => a.localeCompare(b)).map(key => {
    const file = resolve(root, manifest.version, `${key}.json`);
    if (statSync(file).size > 800_000) throw new Error(`France station tile ${key} is too large.`);
    const body = readFileSync(file, "utf8");
    if (!stationTileIsValid(JSON.parse(body), key)) throw new Error(`France station tile ${key} is invalid.`);
    return [key, body];
  });
  const hash = createHash("sha256").update(JSON.stringify(files)).digest("hex");
  if (hash !== manifest.version) throw new Error("France station tiles do not match the manifest version.");
  return files.length;
}
