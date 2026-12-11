/**
 * Reviewed import of official decisions and rules that cannot be parsed
 * automatically. Nothing is accepted without a named reviewer and an official
 * evidence URL; `check` is a dry run.
 *
 *   npm run review -- template rule|ceiling      print a JSON skeleton
 *   npm run review -- check <file.json>          validate and preview, writes nothing
 *   npm run review -- accept <file.json> --reviewer "Name"
 *   npm run review -- list
 *   npm run review -- revoke <id> --reviewer "Name" --reason "text"
 *
 * Accepted records live in ingest/review/accepted/ and are merged into
 * data/v2/official.json by the next `npm run run`.
 */
import fs from "fs";
import { validateRegional } from "./v2/regional";
import path from "path";
import { fileURLToPath } from "url";
import { regulationStatus, validateCeiling, validateRule, type MarginRule, type OfficialCeiling } from "./v2/contracts";

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "review");
const ACCEPTED = path.join(DIR, "accepted");
const REVOKED = path.join(DIR, "revoked");

type Record = OfficialCeiling | MarginRule;

const TEMPLATES: { [k: string]: unknown } = {
  rule: {
    id: "XK-MINTI-YYYY-MM-DD", market: "XK", category: "margin-rule", authority: "", source_url: "https://",
    published_at: "YYYY-MM-DDTHH:MM:SS+01:00", effective_from: null, expires_at: null, temporary: true, scope_text: "",
    margins: [{ scope: "retail", basis: "average supply price", amount: "0.12", currency: "EUR", unit: "L" }],
    superseded_by: null,
  },
  ceiling: {
    id: "AL-BT-YYYY-MM-DD-NNN", market: "AL", category: "official-ceiling", authority: "", publisher: "", decision_number: "",
    decision_date: "YYYY-MM-DD", source_url: "https://", effective_from: "YYYY-MM-DDTHH:MM:00+02:00", expires_at: null,
    validity_text: "", superseded_by: null,
    prices: [{ fuel: "diesel", raw_label: "Gazoil", scope: "retail", amount: "0", currency: "ALL", unit: "L" }],
  },
};

function arg(name: string) {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : undefined;
}

function validate(record: Record, reviewer: string, now: Date): Record {
  const verification = { method: "reviewed-import" as const, verified_at_utc: now.toISOString(), evidence_url: record.source_url, reviewer };
  return record.category === "official-ceiling" ? validateCeiling({ ...record, verification }) : validateRule({ ...record, verification });
}

function preview(r: Record, now: Date) {
  const start = r.category === "official-ceiling" ? r.effective_from : r.effective_from ?? r.published_at;
  console.log(`${r.id} (${r.category}, ${r.market}) from ${start}; expires ${r.expires_at ?? "not stated"}`);
  if (r.category === "official-ceiling") for (const p of r.prices) console.log(`  ${p.scope} ${p.raw_label} → ${p.fuel}: ${p.amount} ${p.currency}/${p.unit}`);
  else for (const m of r.margins) console.log(`  ${m.scope}: ${m.basis} + ${m.amount} ${m.currency}/${m.unit}`);
  console.log(`  Status if rechecked today: ${regulationStatus({ ...r, effective_from: start }, now.toISOString().slice(0, 10), now)}`);
}

export function acceptRecord(file: string, reviewer: string, now = new Date(), dir = ACCEPTED): { id: string; changed: boolean } {
  if (!reviewer.trim()) throw new Error("--reviewer is required");
  const raw = JSON.parse(fs.readFileSync(file, "utf8")) as Record;
  const record = validate(raw, reviewer.trim(), now);
  fs.mkdirSync(dir, { recursive: true });
  const target = path.join(dir, `${record.id}.json`);
  if (fs.existsSync(target)) {
    const existing = JSON.parse(fs.readFileSync(target, "utf8")) as Record;
    const strip = (r: Record) => JSON.stringify({ ...r, verification: undefined });
    // Idempotent: re-accepting identical content changes nothing.
    if (strip(existing) === strip(record)) return { id: record.id, changed: false };
    throw new Error(`${record.id} already accepted with different content; revoke it first`);
  }
  fs.writeFileSync(target, `${JSON.stringify(record, null, 2)}\n`, "utf8");
  return { id: record.id, changed: true };
}

function main() {
  const [command, target] = process.argv.slice(2);
  const now = new Date();
  if (command === "regional-check" && target) {
    const rows = validateRegional(JSON.parse(fs.readFileSync(target, "utf8")), now.toISOString().slice(0, 10));
    for (const row of rows) console.log(`${row.market} · ${row.date} · ${row.tier} · ${row.currency}/L · ${row.sources.map(source => source.url).join(" ")}`);
    return console.log("Valid regional evidence format. Nothing written; content still requires source review.");
  }
  if (command === "template" && target && TEMPLATES[target]) return console.log(JSON.stringify(TEMPLATES[target], null, 2));
  if (command === "check" && target) {
    const record = validate(JSON.parse(fs.readFileSync(target, "utf8")), "dry-run", now);
    preview(record, now);
    return console.log("Valid. Nothing written (dry run).");
  }
  if (command === "accept" && target) {
    const result = acceptRecord(target, arg("--reviewer") ?? "", now);
    return console.log(result.changed ? `Accepted ${result.id}. Run \`npm run run -- --streams=al-decisions,xk-rules\` to publish.` : `${result.id} already accepted; no change.`);
  }
  if (command === "list") {
    for (const name of fs.existsSync(ACCEPTED) ? fs.readdirSync(ACCEPTED).filter((n) => n.endsWith(".json")).sort() : []) preview(JSON.parse(fs.readFileSync(path.join(ACCEPTED, name), "utf8")), now);
    return;
  }
  if (command === "revoke" && target) {
    const reviewer = arg("--reviewer");
    const reason = arg("--reason");
    if (!reviewer || !reason) throw new Error("--reviewer and --reason are required");
    const source = path.join(ACCEPTED, `${target}.json`);
    if (!fs.existsSync(source)) throw new Error(`${target} is not accepted`);
    fs.mkdirSync(REVOKED, { recursive: true });
    const record = JSON.parse(fs.readFileSync(source, "utf8"));
    fs.writeFileSync(path.join(REVOKED, `${target}.json`), `${JSON.stringify({ ...record, revoked: { reviewer, reason, at_utc: now.toISOString() } }, null, 2)}\n`, "utf8");
    fs.unlinkSync(source);
    return console.log(`Revoked ${target}; the audit copy is in ingest/review/revoked/.`);
  }
  console.log("Usage: npm run review -- template rule|ceiling | check <file> | accept <file> --reviewer <name> | list | revoke <id> --reviewer <name> --reason <text>");
  process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); } catch (error) { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; }
}
