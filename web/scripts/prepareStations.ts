import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { REUSE_SNAPSHOT_MS, prepareStationSnapshot, readSnapshot } from "./stationSnapshot";

// Usage: tsx scripts/prepareStations.ts [--restored <dir>] [--refresh]
const args = process.argv.slice(2);
const restoredArg = args.includes("--restored") ? args[args.indexOf("--restored") + 1] : null;
const restored = restoredArg && existsSync(resolve(restoredArg, "latest.json")) ? resolve(restoredArg) : null;
const forceRefresh = args.includes("--refresh");
const disabled = process.env.FR_STATION_PILOT_DISABLED === "true";
const out = resolve(import.meta.dirname, "../public/station-data/fr");
const now = Date.now();

function recentEnough(root: string | null) {
  if (!root) return false;
  try {
    return now - Date.parse(readSnapshot(root).manifest.checkedAt) < REUSE_SNAPSHOT_MS;
  } catch {
    return false;
  }
}

const attempted = !disabled && (forceRefresh || !recentEnough(restored));
let staged: string | null = null;
let fetchError: unknown = null;
if (attempted) {
  staged = mkdtempSync(resolve(tmpdir(), "fr-stations-"));
  try {
    const ingest = resolve(import.meta.dirname, "../../ingest");
    execFileSync(process.execPath, [resolve(ingest, "node_modules/tsx/dist/cli.mjs"), "stationPrices.ts", "--fetch", staged], {
      cwd: ingest, stdio: ["ignore", "inherit", "pipe"], timeout: 180_000, encoding: "utf8",
    });
  } catch (error) {
    const stderr = (error as { stderr?: string }).stderr?.trim();
    fetchError = new Error(stderr || (error instanceof Error ? error.message : String(error)));
  }
}

const { status, pilot, log } = prepareStationSnapshot({ restored, staged, fetchError, attempted, out, now: Date.now(), disabled });
for (const line of log) console.log(line);
console.log(JSON.stringify(status, null, 2));
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `pilot=${pilot}\nstate=${status.state}\n`);
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, [
    "## France station prices",
    `- State: ${status.state}${pilot ? " (pilot on)" : " (pilot off)"}`,
    `- Restored artifact: ${restored ? "yes" : "none"}; fetch attempted: ${attempted ? "yes" : "no"}`,
    `- Snapshot checked: ${status.checkedAt ?? "none"}; newest reported price: ${status.latestObservedAt ?? "none"}`,
    `- Version: ${status.version ?? "none"}; retained previous: ${status.previousVersion ?? "none"}`,
    ...(status.lastError ? [`- Last fetch error: ${status.lastError}`] : []),
    "",
  ].join("\n"));
}
