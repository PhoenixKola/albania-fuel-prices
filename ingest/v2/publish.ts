import crypto from "crypto";
import fs from "fs";
import path from "path";
import type { ManifestFile, StatusFile, StreamState } from "./contracts";

/**
 * Writes every file only after all of them have been generated and
 * validated. Each file goes to a temp name first and is then renamed, and the
 * manifest is written last, so a failure never leaves a half-written file
 * referenced by the manifest. Unchanged files are not rewritten.
 */
export function publish(dataDir: string, files: Record<string, string>, legacy: string[]): string[] {
  const written: string[] = [];
  const staged: Array<[string, string]> = [];
  for (const [rel, body] of Object.entries(files)) {
    const target = path.join(dataDir, rel);
    if (fs.existsSync(target) && fs.readFileSync(target, "utf8") === body) continue;
    fs.mkdirSync(path.dirname(target), { recursive: true });
    const tmp = `${target}.tmp-${process.pid}`;
    fs.writeFileSync(tmp, body, "utf8");
    staged.push([tmp, target]);
  }
  for (const [tmp, target] of staged) { fs.renameSync(tmp, target); written.push(path.relative(dataDir, target).replace(/\\/g, "/")); }

  const versioned = Object.keys(files).filter((rel) => rel.startsWith("v2/") && rel !== "v2/manifest.json").sort();
  const manifest: ManifestFile = {
    schema: "karburanti.manifest.v1",
    files: Object.fromEntries(versioned.map((rel) => {
      const body = fs.readFileSync(path.join(dataDir, rel));
      return [path.basename(rel, ".json"), { path: `data/${rel}`, bytes: body.length, sha256: crypto.createHash("sha256").update(body).digest("hex") }];
    })),
    legacy: legacy.map((rel) => `data/${rel}`),
  };
  const manifestBody = `${JSON.stringify(manifest, null, 2)}\n`;
  const manifestPath = path.join(dataDir, "v2", "manifest.json");
  if (!fs.existsSync(manifestPath) || fs.readFileSync(manifestPath, "utf8") !== manifestBody) {
    fs.writeFileSync(`${manifestPath}.tmp-${process.pid}`, manifestBody, "utf8");
    fs.renameSync(`${manifestPath}.tmp-${process.pid}`, manifestPath);
    written.push("v2/manifest.json");
  }
  return written;
}

export type StreamReport = { id: string; status: "updated" | "unchanged" | "unavailable" | "quarantined" | "invalid" | "disabled"; detail: string; sourceDate: string | null; alert?: string };

/** A state's `since` moves only when the status changes, so healthy days do not create commits. */
export function nextStatus(previous: StatusFile | undefined, reports: StreamReport[], now: Date): StatusFile {
  const day = now.toISOString().slice(0, 10);
  const streams: StatusFile["streams"] = {};
  for (const r of reports) {
    const old = previous?.streams[r.id];
    const status: StreamState["status"] = r.status === "updated" || r.status === "unchanged" ? "ok" : r.status;
    const sameState = old?.status === status;
    streams[r.id] = {
      status,
      since: sameState ? old.since : day,
      source_date: r.sourceDate ?? old?.source_date ?? null,
      // Detail is the reason for the transition; per-run text lives in the run summary and alerts.
      detail: sameState ? old.detail : r.detail,
    };
  }
  return { schema: "karburanti.status.v1", streams };
}

/** Thresholds after which an unhealthy stream opens the single health issue. */
const ALERT_AFTER_DAYS: Record<string, number> = { europe: 3, "kosovo-reference": 14, "al-decisions": 3, "xk-rules": 3, "eu-weekly": 10 };
const EUROPE_STALE_DAYS = 10;
/** The bulletin usually skips one or two weeks over Christmas and New Year. */
export function euBulletinAlertDays(now: Date) {
  const month = now.getUTCMonth(), day = now.getUTCDate();
  return (month === 11 && day >= 15) || (month === 0 && day <= 20) ? 26 : ALERT_AFTER_DAYS["eu-weekly"];
}

export function healthAlerts(status: StatusFile, reports: StreamReport[], now: Date): string[] {
  const alerts: string[] = [];
  const age = (date: string) => Math.floor((now.getTime() - Date.parse(`${date}T00:00:00Z`)) / 86_400_000);
  for (const r of reports) {
    if (r.alert) alerts.push(`**${r.id}**: ${r.alert}`);
    const state = status.streams[r.id];
    if (!state || state.status === "ok" || state.status === "disabled" || r.alert) continue;
    if (age(state.since) >= (ALERT_AFTER_DAYS[r.id] ?? 3)) alerts.push(`**${r.id}**: ${state.status} since ${state.since} — ${state.detail}`);
  }
  const europe = status.streams.europe;
  if (europe?.status !== "disabled" && europe?.source_date && age(europe.source_date) >= EUROPE_STALE_DAYS) alerts.push(`**europe**: newest accepted publication is ${europe.source_date} (${age(europe.source_date)} days old).`);
  const bulletin = status.streams["eu-weekly"];
  if (bulletin?.source_date && age(bulletin.source_date) >= euBulletinAlertDays(now)) alerts.push(`**eu-weekly**: newest accepted bulletin is ${bulletin.source_date} (${age(bulletin.source_date)} days old).`);
  return alerts;
}
