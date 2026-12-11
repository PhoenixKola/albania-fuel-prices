import { randomUUID } from "node:crypto";
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { eligibleContributions, reviewContribution, stationRegistry, submitContribution, type AuditEvent } from "./v2/albaniaContributions";

const localDir = fileURLToPath(new URL("../.local/station-contributions/", import.meta.url));
const audit = resolve(localDir, "audit.json");
const lock = resolve(localDir, "audit.lock");

function readJson(file: string, maxBytes: number): unknown {
  if (statSync(file).size > maxBytes) throw new Error("Local file exceeds pilot size limit.");
  try {
    return JSON.parse(readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
  } catch {
    throw new Error("Invalid local JSON file.");
  }
}

function main() {
  const [command, snapshot, input, ...extra] = process.argv.slice(2);
  if (!snapshot || extra.length || (command !== "submit" && command !== "review" && command !== "eligible") ||
    (command === "eligible" ? !!input : !input)) {
    throw new Error("Usage: npm run stations:al-review -- <submit|review|eligible> <reviewed-snapshot.json> [input.json]");
  }
  const registry = stationRegistry(readJson(snapshot, 4_000_000));
  const eventInput = command === "eligible" ? null : readJson(input, 4_096);
  mkdirSync(localDir, { recursive: true, mode: 0o700 });
  const descriptor = openSync(lock, "wx", 0o600);
  const temp = resolve(localDir, `audit-${randomUUID()}.tmp`);
  try {
    const stored = existsSync(audit) ? readJson(audit, 2_000_000) : [];
    if (!Array.isArray(stored)) throw new Error("Audit file is invalid. Restore from a trusted private backup.");
    const events: AuditEvent[] = stored;
    if (command === "eligible") {
      const result = eligibleContributions(events, registry);
      console.log(`${result.length} eligible observation(s) in the private audit. Public export is disabled.`);
      return;
    }
    const allowlist = command === "review" ? readJson(resolve(localDir, "moderators.json"), 4_096) : [];
    if (!Array.isArray(allowlist) || !allowlist.every(v => typeof v === "string" && /^[A-Z]{2,8}-[0-9]{1,3}$/.test(v))) {
      throw new Error("Set up a private moderator allowlist first.");
    }
    const event = command === "submit"
      ? submitContribution(eventInput, randomUUID(), registry, events)
      : reviewContribution(eventInput, registry, new Set<string>(allowlist), events);
    const output = JSON.stringify([...events, event], null, 2) + "\n";
    if (Buffer.byteLength(output) > 2_000_000) throw new Error("Audit size limit reached. Archive privately before continuing.");
    writeFileSync(temp, output, { mode: 0o600, flag: "wx" });
    renameSync(temp, audit);
    console.log(`Recorded ${event.kind} for ${event.id}.`);
  } finally {
    closeSync(descriptor);
    unlinkSync(lock);
    if (existsSync(temp)) unlinkSync(temp);
  }
}

try {
  main();
} catch (error) {
  const detail = error instanceof Error && !("code" in error) ? error.message : "Could not access the private pilot files. Check paths, permissions and the audit lock.";
  console.error(detail);
  process.exitCode = 1;
}
