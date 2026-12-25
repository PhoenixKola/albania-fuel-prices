import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const relevantPaths = ["web", "shared", "data", ".github/workflows/deploy-web.yml"];
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const marker = (html, name) => html.match(new RegExp(`<meta\\s+name="${name}"\\s+content="([^"]*)"`, "i"))?.[1] ?? null;

export function parseLiveMarkers(html) {
  return { asOf: marker(html, "data-as-of"), euAsOf: marker(html, "eu-reference-as-of"), buildDate: marker(html, "build-date"), buildSha: marker(html, "build-sha") };
}

export function assessEu(liveWeek, repoWeek) {
  if (!liveWeek || !/^\d{4}-\d{2}-\d{2}$/.test(liveWeek)) throw new Error("Missing or invalid eu-reference-as-of marker");
  if (liveWeek < repoWeek) throw new Error(`Deployment lag: live EU reference week ${liveWeek}, repository ${repoWeek}`);
  return liveWeek;
}

const HOUR = 3_600_000;
/** Pointer, status and a few tiles of the France station snapshot, as served. */
export function assessFrance({ pointer, status, tiles }, now = new Date()) {
  const m = pointer.json;
  if (!pointer.isJson || !m || m.schema !== "karburanti.station-retail.v1" || !/^[a-f0-9]{64}$/.test(m.version ?? "") || !Array.isArray(m.cells) || !m.cells.length) {
    throw new Error("France pointer is missing or not the station manifest (SPA fallback?)");
  }
  if (!/max-age=300\b/.test(pointer.cacheControl ?? "")) throw new Error(`France pointer cache header is ${pointer.cacheControl ?? "missing"}`);
  const ageHours = (now.getTime() - Date.parse(m.checkedAt)) / HOUR;
  if (!Number.isFinite(ageHours) || ageHours < -0.1) throw new Error(`France snapshot check time is invalid: ${m.checkedAt}`);
  if (ageHours > 72) throw new Error(`France snapshot is ${Math.round(ageHours)} hours old; the 72-hour gate should have switched the feature off`);
  if (!status.isJson || status.json?.version !== m.version || status.json?.checkedAt !== m.checkedAt) throw new Error("France status.json does not describe the live pointer");
  for (const tile of tiles) {
    if (!tile.isJson || !Array.isArray(tile.json) || !tile.json.every((s) => /^fr-prix-carburants:\d+$/.test(s?.id ?? ""))) throw new Error(`France tile ${tile.key} is missing or invalid`);
    if (!/immutable/.test(tile.cacheControl ?? "")) throw new Error(`France tile ${tile.key} is not served as immutable`);
  }
  const warnings = [];
  if (ageHours > 12) warnings.push(`France snapshot last checked ${Math.round(ageHours)} hours ago (refresh runs every 6 hours; see the France station prices health issue).`);
  if (status.json.state === "degraded") warnings.push(`France feed refresh is failing; serving the snapshot checked ${m.checkedAt}.`);
  return { version: m.version, checkedAt: m.checkedAt, latestObservedAt: status.json.latestObservedAt, state: status.json.state, ageHours, warnings };
}

async function getJson(path) {
  const response = await fetch(`https://karburantisot.com${path}`, { headers: { "Cache-Control": "no-cache" }, signal: AbortSignal.timeout(10_000) });
  const type = response.headers.get("content-type") ?? "";
  let json = null;
  if (response.ok && type.includes("json")) { try { json = await response.json(); } catch { json = null; } }
  return { isJson: json !== null, json, cacheControl: response.headers.get("cache-control") };
}

async function checkFrance() {
  const pointer = await getJson("/station-data/fr/latest.json");
  if (!pointer.isJson) return assessFrance({ pointer, status: {}, tiles: [] });
  const cells = pointer.json.cells ?? [];
  const keys = [...new Set([cells[0], cells[Math.floor(cells.length / 2)], cells.at(-1)])].filter(Boolean);
  const tiles = await Promise.all(keys.map(async (key) => ({ key, ...(await getJson(`/station-data/fr/${pointer.json.version}/${key}.json`)) })));
  return assessFrance({ pointer, status: await getJson("/station-data/fr/status.json"), tiles });
}

function dateDay(value, label, now) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error(`Missing or invalid ${label} marker`);
  const parsed = new Date(`${value}T00:00:00Z`);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value || parsed.getTime() > now.getTime()) throw new Error(`Impossible ${label} date: ${value}`);
  return parsed.getTime();
}

export function assessLive({ live, repoAsOf, relevantChanges = false, legacyCovered = false, now = new Date() }) {
  const sourceDay = dateDay(live.asOf, "data-as-of", now);
  const buildDay = dateDay(live.buildDate, "build-date", now);
  dateDay(repoAsOf, "repository source", now);
  if (buildDay < sourceDay) throw new Error("Build date predates the published fuel data");
  if (live.asOf < repoAsOf) throw new Error(`Deployment lag: live publication ${live.asOf}, accepted repository publication ${repoAsOf}`);
  if (live.asOf > repoAsOf) return { status: "RACE", ageDays: Math.floor((Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - sourceDay) / 86_400_000) };
  if (!live.buildSha && !legacyCovered) throw new Error("Live build lacks build-sha and predates a deployment-relevant change");
  if (live.buildSha && !/^[0-9a-f]{40}$/.test(live.buildSha)) throw new Error("Invalid build-sha marker");
  if (relevantChanges) throw new Error(`Deployment lag: web/data/build changes after live build ${live.buildSha}`);
  return { status: "HEALTHY", ageDays: Math.floor((Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - sourceDay) / 86_400_000), legacy: !live.buildSha };
}

/** Check crawlable regional data rather than interpreting a green EU deployment as regional availability. */
export function assessRegional(html, regional, official, now = new Date()) {
  const lines = [];
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Tirane", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const clock = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Tirane", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now);
  for (const market of ["AL", "XK"]) {
    const dates = [
      ...(regional.notices ?? []).filter(row => row.market === market && (row.date < today || (row.date === today && (!row.time || row.time <= clock))) && Object.keys(row.prices ?? {}).length).map(row => row.date),
      ...(official.markets?.[market]?.ceilings ?? []).filter(row => Date.parse(row.effective_from) <= now.getTime() && row.prices.some(price => price.scope === "retail" && price.currency === (market === "AL" ? "ALL" : "EUR"))).map(row => row.decision_date),
    ];
    const expected = dates.sort().at(-1);
    const tag = [...html.matchAll(/<section\b[^>]*>/g)].map(match => match[0]).find(section => section.includes(`data-regional-market="${market}"`));
    const liveDate = tag?.match(/data-regional-date="([^"]*)"/)?.[1];
    const count = Number(tag?.match(/data-regional-prices="(\d+)"/)?.[1]);
    if (!tag || !Number.isInteger(count)) throw new Error(`Missing regional availability marker for ${market}`);
    const lead = market === "AL" ? regional.alLead : regional.xkLead;
    const accepted = regional.notices?.find(row => row.market === market && row.date === expected);
    const scheduled = regional.notices?.some(row => row.market === market && row.date === today && row.time > clock && row.date === lead?.date && !lead.revision);
    const pending = !scheduled && lead && (!expected || lead.date > expected || (lead.date === expected && (lead.revision || (lead.through ?? lead.date) > (accepted?.through ?? expected))));
    if (pending) {
      const visible = tag.match(/data-regional-pending="([^"]*)"/)?.[1];
      if (visible !== lead.date) throw new Error(`Missing published review status for ${market} notice ${lead.date}`);
      // The ingest workflow tracks outstanding source reviews in its health issue.
      // A correctly disclosed pending review is a source warning, while a missing
      // notice or review marker still fails deployment verification.
      lines.push(`::warning::${market}: notice ${lead.date} is awaiting review. ${lead.url}`);
    } else if (accepted?.daily && (accepted.through ?? accepted.date) < today) {
      lines.push(`::warning::${market}: last reviewed notice expired ${accepted.through ?? accepted.date}.`);
    }
    if (!expected) {
      if (count !== 0 || liveDate) throw new Error(`Unexpected regional prices for ${market}`);
      lines.push(`::warning::${market}: no accepted dated regional prices in repository.`);
      continue;
    }
    if (liveDate !== expected || count < 1) throw new Error(`Regional deployment mismatch for ${market}: expected ${expected}, found ${liveDate || "none"} (${count} prices)`);
    lines.push(`${market}: ${count} dated regional price(s), ${liveDate}; not proof of current pump prices.`);
  }
  return lines;
}

async function getPage(path) {
  const response = await fetch(`https://karburantisot.com${path}?verification=${Date.now()}`, {
    headers: { "Cache-Control": "no-cache", Pragma: "no-cache" }, signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`${path} HTTP ${response.status}`);
  return response.text();
}

/** The dated regional markers are on the Albania and Kosovo pages, not the homepage. */
async function fetchLive() {
  const [home, ...regional] = await Promise.all(["/", "/fuel-prices/albania", "/fuel-prices/kosovo"].map(getPage));
  return { ...parseLiveMarkers(home), regionalHtml: regional.join("\n") };
}

function buildCoverage(live) {
  if (!live.buildSha) {
    const latestRelevantDate = git("log", "-1", "--format=%cs", "HEAD", "--", ...relevantPaths);
    return { legacyCovered: !!latestRelevantDate && live.buildDate >= latestRelevantDate, relevantChanges: false };
  }
  try {
    git("cat-file", "-e", `${live.buildSha}^{commit}`);
    git("merge-base", "--is-ancestor", live.buildSha, "HEAD");
  } catch {
    git("fetch", "origin", "main");
    try {
      git("cat-file", "-e", `${live.buildSha}^{commit}`);
      git("merge-base", "--is-ancestor", "HEAD", live.buildSha);
      git("merge-base", "--is-ancestor", live.buildSha, "origin/main");
      return { race: true, legacyCovered: false, relevantChanges: false };
    } catch { throw new Error(`Live build ${live.buildSha} is not part of current main history`); }
  }
  return { legacyCovered: false, relevantChanges: !!git("diff", "--name-only", `${live.buildSha}..HEAD`, "--", ...relevantPaths) };
}

export async function main() {
  const latest = JSON.parse(fs.readFileSync("data/latest.json", "utf8"));
  const repoAsOf = latest.as_of;
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const live = await fetchLive();
      const preliminary = assessLive({ live, repoAsOf, legacyCovered: true });
      if (preliminary.status === "RACE") {
        git("fetch", "origin", "main");
        const remote = JSON.parse(git("show", "origin/main:data/latest.json"));
        if (remote.as_of !== live.asOf) throw new Error(`Live publication ${live.asOf} is newer than checkout ${repoAsOf}, but not confirmed on remote main`);
        console.log(`::warning::A newer accepted publication ${live.asOf} deployed during verification; rerun against current main.`);
        return;
      }
      const coverage = buildCoverage(live);
      if (coverage.race) {
        console.log(`::warning::A newer web build ${live.buildSha} deployed during verification; rerun against current main.`);
        return;
      }
      const result = assessLive({ live, repoAsOf, ...coverage });
      const repoEu = JSON.parse(fs.readFileSync("data/v2/eu-weekly.json", "utf8")).weeks.map((w) => w.as_of).sort().at(-1);
      assessEu(live.euAsOf, repoEu);
      const lines = [`EU reference week: ${live.euAsOf} (repository ${repoEu})`, `App feed reference week: ${live.asOf}`, `Accepted repository publication: ${repoAsOf}`, `Live build date: ${live.buildDate}`, `Live build commit: ${live.buildSha ?? "legacy marker absent"}`, "Deployment integrity: healthy"];
      const regional = JSON.parse(fs.readFileSync("data/v2/regional.json", "utf8"));
      const official = JSON.parse(fs.readFileSync("data/v2/official.json", "utf8"));
      const euState = JSON.parse(fs.readFileSync("data/v2/status.json", "utf8")).streams["eu-weekly"];
      if (euState && ["unavailable", "quarantined"].includes(euState.status)) {
        lines.push(`::error::EU import ${euState.status}: ${euState.detail}`);
      }
      lines.push(...assessRegional(live.regionalHtml, regional, official));
      if (result.legacy) lines.push("Legacy build marker: publication matches and build date covers latest web/data change; commit-level verification begins after next deploy.");
      const euAgeDays = Math.floor((Date.now() - Date.parse(`${live.euAsOf}T00:00:00Z`)) / 86_400_000);
      const day = new Date();
      const holiday = (day.getUTCMonth() === 11 && day.getUTCDate() >= 15) || (day.getUTCMonth() === 0 && day.getUTCDate() <= 20);
      if (euAgeDays > Number(process.env.SOURCE_AGE_WARNING_DAYS || (holiday ? 26 : 10))) {
        const warning = `EU reference week is ${euAgeDays} days old; website and repository agree. Review the Weekly Oil Bulletin stream separately.`;
        lines.push(`::error::${warning}`);
      }
      if (process.env.FR_STATION_PILOT_DISABLED === "true") lines.push("France station prices: disabled by FR_STATION_PILOT_DISABLED.");
      else {
        const fr = await checkFrance();
        lines.push(`France station prices: ${fr.state}, version ${fr.version.slice(0, 12)}, checked ${fr.checkedAt} (${fr.ageHours.toFixed(1)} h), newest reported price ${fr.latestObservedAt}`);
        for (const warning of fr.warnings) { console.log(`::warning::${warning}`); lines.push(warning); }
      }
      console.log(lines.join("\n"));
      if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Live site verification\n${lines.map((line) => `- ${line}`).join("\n")}\n`);
      if (lines.some(line => line.startsWith("::error::"))) process.exitCode = 1;
      return;
    } catch (error) {
      lastError = error;
      if (attempt < 3) await pause(4_000);
    }
  }
  throw lastError;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => { console.error(`::error::${error instanceof Error ? error.message : String(error)}`); process.exitCode = 1; });
}
