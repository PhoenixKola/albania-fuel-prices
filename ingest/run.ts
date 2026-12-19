import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import { canonicalEurope, selectEurope, type PriceChange } from "./decision";
import { validSourceDate } from "./sourceDate";
import { KOSOVO_FUELO_URL, parseCargopediaEurope, parseKosovoFromFuelo, parseTollsEurope, type CountryPrices } from "./providers/europeTables";
import { composeLegacy, validateHistory, type EuropeTable, type HistoryEurope, type LatestEurope } from "./streams/legacy";
import { runAlbaniaDecisions, runKosovoRules } from "./streams/official";
import { alNoticeHealth } from "./streams/regionalHealth";
import { importMintiNotice, mergeRegionalNotices } from "./v2/mintiOcr";
import { runEuWeekly } from "./streams/euWeekly";
import { healthAlerts, nextStatus, publish, type StreamReport } from "./v2/publish";
import { OFFICIAL_POLICY, validateCeiling, validateRule, type EuWeeklyFile, type MarginRule, type OfficialCeiling, type OfficialFile, type StatusFile } from "./v2/contracts";
import { ALBANIA_NOTICE_FEED, MINTI_HOME, MINTI_NEWS, albaniaNoticeLinks, mintiDailyLinks, mintiNoticeImage, validateRegional, type RegionalLead } from "./v2/regional";
import { createHash } from "node:crypto";
import { composeAppFeed, EU_SOURCE, FX_URLS, parseAllPerEur, sameFeed } from "./streams/appFeed";
import type { RegionalNotice } from "./v2/regional";

export { getLastCountryFromHistory, upsertCountry } from "./streams/legacy";
export { parseCargopediaEurope, parseKosovoFromFuelo, parseTollsEurope } from "./providers/europeTables";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA = path.join(ROOT, "data");
const REVIEWED = path.join(ROOT, "ingest", "review", "accepted");
const UA = "KarburantiSot-ingest/2.0 (+https://karburantisot.com)";

type Registry = { sources: Array<{ id: string; automation: string; redistribution: string }> };

const EUROPE_PROVIDERS = [
  { id: "cargopedia", source: "cargopedia.net", url: "https://www.cargopedia.net/europe-fuel-prices", parser: parseCargopediaEurope },
  { id: "tolls-eu", source: "tolls.eu", url: "https://www.tolls.eu/fuel-prices", parser: parseTollsEurope },
];

async function fetchWithRetry(url: string, timeoutMs: number): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(timeoutMs),
        redirect: new URL(url).hostname === "minti.rks-gov.net" ? "error" : "follow" });
      if (res.ok) return res;
      lastError = new Error(`HTTP ${res.status}`);
      // Defer rate-limited sources to the next scheduled run.
      if (res.status < 500) break;
    } catch (error) { lastError = error; }
    if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 2000 + Math.random() * 1000));
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

const MAX_BYTES = 8_000_000;
async function boundedBody(response: Response) {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("empty response");
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  try {
    if (Number(response.headers.get("content-length")) > MAX_BYTES) throw new Error("response too large");
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return Buffer.concat(chunks, bytes);
      bytes += value.length;
      if (bytes > MAX_BYTES) throw new Error("response too large");
      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
export async function fetchText(url: string) {
  return (await boundedBody(await fetchWithRetry(url, 15_000))).toString("utf8").replace(/^\uFEFF/, "");
}
async function fetchBuffer(url: string) {
  return boundedBody(await fetchWithRetry(url, 30_000));
}

export type Deps = {
  now: Date;
  only?: Set<string>;
  dataDir: string;
  reviewedDir: string;
  fetchText: (url: string) => Promise<string>;
  fetchBuffer: (url: string) => Promise<Buffer>;
};

function readJsonIn<T>(dataDir: string, rel: string): T | undefined {
  const file = path.join(dataDir, rel);
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) as T : undefined;
}

/** Reviewed records imported with `npm run review`. */
export function loadReviewed(dir = REVIEWED): { ceilings: OfficialCeiling[]; rules: MarginRule[] } {
  const ceilings: OfficialCeiling[] = [];
  const rules: MarginRule[] = [];
  if (!fs.existsSync(dir)) return { ceilings, rules };
  for (const name of fs.readdirSync(dir).filter((n) => n.endsWith(".json")).sort()) {
    const record = JSON.parse(fs.readFileSync(path.join(dir, name), "utf8"));
    if (record.category === "official-ceiling") ceilings.push(validateCeiling(record));
    else if (record.category === "margin-rule") rules.push(validateRule(record));
    else throw new Error(`Unknown reviewed record ${name}`);
  }
  return { ceilings, rules };
}

function report(title: string, lines: string[]) {
  const body = [`## Fuel ingest: ${title}`, ...lines].join("\n");
  console.log(body);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${body}\n`);
}

function output(values: Record<string, string>) {
  if (!process.env.GITHUB_OUTPUT) return;
  fs.appendFileSync(process.env.GITHUB_OUTPUT, Object.entries(values).map(([k, v]) => v.includes("\n") ? `${k}<<__EOF__\n${v}\n__EOF__\n` : `${k}=${v}\n`).join(""));
}

const json = (value: unknown, pretty = true) => `${pretty ? JSON.stringify(value, null, 2) : JSON.stringify(value)}\n`;

export async function main(deps: Deps) {
  const { now, only, dataDir, fetchText } = deps;
  const readJson = <T>(rel: string) => readJsonIn<T>(dataDir, rel);
  const runs = (id: string) => !only || only.has(id);
  const registry = readJson<Registry>("v2/sources.json");
  if (!registry) throw new Error("data/v2/sources.json is missing");
  const automation = new Map(registry.sources.map((s) => [s.id, s.automation]));
  const redistributable = (id: string) => registry.sources.some(source =>
    source.id === id && ["allowed", "allowed-existing-use"].includes(source.automation)
    && ["allowed", "allowed-with-attribution"].includes(source.redistribution));
  const reports: StreamReport[] = [];
  const files: Record<string, string> = {};
  let conflict: PriceChange[] = [];
  let europeStatus = "UNCHANGED";

  // ---- Legacy feed: Europe table and Kosovo reference are independent streams.
  if (runs("europe") || runs("kosovo-reference")) {
    const previous = readJson<LatestEurope>("latest.json");
    if (previous && (previous.region !== "Europe" || previous.unit !== "EUR_per_liter" || !validSourceDate(previous.as_of, now))) throw new Error("Stored latest snapshot is invalid; refusing to overwrite it.");
    if (previous && previous.source !== EU_SOURCE) canonicalEurope(previous.countries);
    const storedHistory = readJson<unknown>("history.json");
    const history: HistoryEurope = storedHistory ? validateHistory(storedHistory) : { region: "Europe", unit: "EUR_per_liter", series: [] };

    let europe: EuropeTable | null = null;
    if (runs("europe")) {
      const providers = EUROPE_PROVIDERS.filter((p) => {
        const enabled = redistributable(p.id);
        if (!enabled) console.log(`Skipping ${p.id}: automation or redistribution is not approved`);
        return enabled;
      });
      const selection = providers.length ? await selectEurope(providers.map((p) => ({ name: p.id, load: async () => ({ source: p.source, url: p.url, ...p.parser(await fetchText(p.url)) }) })), previous, now) : null;
      if (selection) europeStatus = selection.status;
      if (!selection) {
        reports.push({ id: "europe", status: "disabled", detail: "Retired: no legacy Europe provider has verified automation and redistribution rights. data/latest.json is rebuilt for installed apps from the EU Weekly Oil Bulletin and dated regional notices.", sourceDate: previous?.as_of ?? null });
      } else if (selection.status === "UPDATED") {
        europe = selection.table;
        reports.push({ id: "europe", status: "updated", detail: `${europe.source} ${europe.as_of}${selection.sourceBreak ? ` — provider changed from ${previous?.source}; trends restart from this reading` : ""}`, sourceDate: europe.as_of });
      } else if (selection.status === "SOURCE_DATE_CONFLICT") {
        conflict = selection.changes;
        reports.push({ id: "europe", status: "quarantined", detail: `${selection.table.source} changed ${selection.changes.length} values without advancing publication ${selection.table.as_of}; accepted data preserved.`, sourceDate: previous?.as_of ?? null });
      } else {
        reports.push({ id: "europe", status: selection.status === "UNCHANGED" ? "unchanged" : "unavailable", detail: selection.notes.join("; ") || "No provider enabled", sourceDate: previous?.as_of ?? null });
      }
    }

    let kosovo: CountryPrices | null = null;
    if (runs("kosovo-reference") && !redistributable("fuelo-kosovo")) {
      reports.push({ id: "kosovo-reference", status: "disabled", detail: "Retired: Fuelo redistribution is not verified; regional notices are separate.", sourceDate: null });
    } else if (runs("kosovo-reference")) {
      try {
        kosovo = parseKosovoFromFuelo(await fetchText(KOSOVO_FUELO_URL));
        const acceptedDate = previous?.countries.find((c) => c.country === "Kosovo")?.source_as_of;
        reports.push(kosovo
          ? { id: "kosovo-reference", status: !acceptedDate || kosovo.source_as_of! > acceptedDate ? "updated" : "unchanged", detail: `fuelo.net reading ${kosovo.source_as_of}`, sourceDate: kosovo.source_as_of! }
          : { id: "kosovo-reference", status: "unavailable", detail: "fuelo.net lists no dated Kosovo row with a real price (zero placeholders only).", sourceDate: acceptedDate ?? null });
      } catch (error) {
        reports.push({ id: "kosovo-reference", status: "unavailable", detail: `fuelo.net fetch failed: ${error instanceof Error ? error.message : String(error)}`, sourceDate: null });
      }
    }

    const legacy = previous?.source === EU_SOURCE && !europe && !kosovo ? null : composeLegacy(previous, history, europe, kosovo, now);
    if (legacy?.changed) {
      files["latest.json"] = json(legacy.latest);
      files["history.json"] = json(legacy.history);
      files["trends.json"] = JSON.stringify(legacy.trends);
    }
    if (legacy?.notes.length) console.log(legacy.notes.join("\n"));
  }

  // ---- Official decisions and rules (data/v2/official.json).
  const official = readJson<OfficialFile>("v2/official.json");
  const nextOfficial: OfficialFile = { schema: "karburanti.official.v1", policy: { ...OFFICIAL_POLICY }, markets: { ...(official?.markets ?? {}) } };
  const reviewed = loadReviewed(deps.reviewedDir);
  if (runs("al-decisions") && automation.get("al-customs-board") === "allowed") {
    const { regulation, outcome } = await runAlbaniaDecisions(official?.markets.AL, reviewed.ceilings.filter((c) => c.market === "AL"), fetchText, now);
    nextOfficial.markets.AL = regulation;
    reports.push({ id: "al-decisions", ...outcome });
  }
  if (runs("xk-rules") && automation.get("xk-minti") === "discovery-only") {
    const { regulation, outcome } = await runKosovoRules(official?.markets.XK, reviewed.rules.filter((r) => r.market === "XK"), fetchText, now);
    nextOfficial.markets.XK = regulation;
    reports.push({ id: "xk-rules", ...outcome });
  }
  for (const market of Object.values(nextOfficial.markets)) { market.ceilings.forEach(validateCeiling); market.rules.forEach(validateRule); }
  files["v2/official.json"] = json(nextOfficial);

  const storedRegional = readJson<{ schema: string; notices: unknown; alLead?: RegionalLead | null; xkLead: RegionalLead | null }>("v2/regional.json");
  const reviewedRegional = readJsonIn<unknown>(path.dirname(deps.reviewedDir), "regional.json") ?? storedRegional?.notices;
  if (reviewedRegional !== undefined) {
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Tirane", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
    let notices = mergeRegionalNotices(validateRegional(reviewedRegional, today), validateRegional(storedRegional?.notices ?? [], today), today);
    let alLead = storedRegional?.alLead ?? null;
    let xkLead = storedRegional?.xkLead ?? null;
    if (runs("regional-notices")) {
      const al = notices.find(notice => notice.market === "AL");
      const alDiscovery = fetchText(ALBANIA_NOTICE_FEED).then(albaniaNoticeLinks).then(entries => entries.find(entry => entry.date <= today) ?? null).catch(() => null);
      let xk = notices.find(notice => notice.market === "XK");
      try {
        const results = await Promise.allSettled([
          fetchText(MINTI_HOME),
          fetchText(MINTI_NEWS),
          (async () => {
            const index = await fetchText("https://minti.rks-gov.net/sitemap_index.xml");
            const recent = [...index.matchAll(/<loc>(https:\/\/minti\.rks-gov\.net\/news-sitemap(\d*)\.xml)<\/loc>/g)]
              .sort((a, b) => Number(b[2]) - Number(a[2])).slice(0, 2);
            return (await Promise.allSettled(recent.map(([, url]) => fetchText(url))))
              .flatMap(result => result.status === "fulfilled" ? [result.value] : []).join("\n");
          })(),
        ]);
        let lead = results.flatMap(result => result.status === "fulfilled" ? mintiDailyLinks(result.value) : [])
          .filter(entry => entry.date <= today).sort((a, b) => b.date.localeCompare(a.date) || (b.through ?? b.date).localeCompare(a.through ?? a.date) || Number(a.url.includes("/sr/") || a.url.includes("/en/")) - Number(b.url.includes("/sr/") || b.url.includes("/en/")))[0];
        // The news listing can lag behind the published daily page. Require both
        // the dated heading and the ministry image before surfacing a review lead.
        if (!lead || (lead.through ?? lead.date) < today) {
          const url = `${MINTI_HOME}news/cmimet-e-derivateve-te-naftes-per-daten-${today.split("-").reverse().join("-")}/`;
          const html = await fetchText(url).catch(() => "");
          if (mintiNoticeImage(html, today)) lead = { url, date: today };
        }
        if (!lead) throw new Error("No dated daily notices found on the ministry news index.");
        let revision = false;
        if (xk?.document && xk.date === lead.date) {
          const source = xk.sources[0].url;
          if (!mintiDailyLinks(`<loc>${source}</loc>`).length) throw new Error("Reviewed MINTI notice URL is not a dated announcement.");
          const document = mintiNoticeImage(await fetchText(source), xk.date, xk.through);
          revision = document !== xk.document.url || createHash("sha256").update(await deps.fetchBuffer(xk.document.url)).digest("hex") !== xk.document.sha256.toLowerCase();
        }
        if (!xkLead || lead.date >= xkLead.date) xkLead = revision ? { ...lead, revision } : lead;
        let ocrError: string | undefined;
        if (registry.sources.some(source => source.id === "xk-minti-daily" && source.automation === "validated-ocr" && source.redistribution === "facts-with-attribution")
          && (!xk || xkLead.date > xk.date)) {
          try {
            const verified = await importMintiNotice(xkLead, today, fetchText, deps.fetchBuffer);
            notices = mergeRegionalNotices(notices, [verified], today);
            xk = notices.find(notice => notice.market === "XK");
          } catch (error) {
            ocrError = error instanceof Error ? error.message : String(error);
          }
        }
        const pending = !xk || xkLead.date > xk.date || (xkLead.date === xk.date && ((xkLead.through ?? xkLead.date) > (xk.through ?? xk.date) || xkLead.revision)) || xk.tier === "reported-ceiling";
        const expired = !!xk && (xk.through ?? xk.date) < today;
        reports.push({ id: "xk-daily-ceilings", status: pending ? "quarantined" : expired ? "unavailable" : "unchanged", sourceDate: xk?.date ?? null,
          detail: pending ? "Ministry announcement awaiting document review." + (ocrError ? " Automatic extraction rejected: " + ocrError : "") : expired ? "Verified Kosovo notice has expired; no newer verified prices available." : xk?.document?.method === "ocr-validated" ? "Latest ministry announcement automatically validated by matching OCR passes." : "Latest ministry announcement reviewed.",
          ...(pending ? { alert: `Kosovo: review the ministry's announcement for ${xkLead.date}${xkLead.through ? ` through ${xkLead.through}` : ""}: ${xkLead.url}` } : {}) });
      } catch (error) {
        reports.push({ id: "xk-daily-ceilings", status: "unavailable", sourceDate: xk?.date ?? null,
          detail: error instanceof Error ? error.message : "MINTI daily index unavailable." });
      }
      const alCandidate = await alDiscovery;
      if (alCandidate && (!alLead || alCandidate.date >= alLead.date)) alLead = alCandidate;
      reports.push(alNoticeHealth(al, nextOfficial.markets.AL?.ceilings ?? [], reports.find(report => report.id === "al-decisions"), now, alLead));
    }
    files["v2/regional.json"] = json({ schema: "karburanti.regional-notices.v1", notices, alLead, xkLead });
  }

  // ---- EU Weekly Oil Bulletin (data/v2/eu-weekly.json), a separate series.
  const eu = readJson<EuWeeklyFile>("v2/eu-weekly.json");
  if (runs("eu-weekly") && automation.get("eu-weekly-oil-bulletin") === "allowed") {
    const { file, outcome } = await runEuWeekly(eu, fetchText, deps.fetchBuffer, now);
    if (file) files["v2/eu-weekly.json"] = json(file);
    reports.push({ id: "eu-weekly", ...outcome });
  } else if (eu) files["v2/eu-weekly.json"] = json(eu);

  // ---- App feed (data/latest.json + data/trends.json) rebuilt from accepted inputs.
  if (runs("eu-weekly") || runs("regional-notices") || runs("app-feed")) {
    const parse = <T>(rel: string) => (files[rel] ? JSON.parse(files[rel]) as T : readJson<T>(rel));
    let allPerEur: number | null = null;
    for (const url of FX_URLS) {
      allPerEur = await fetchText(url).then(parseAllPerEur, () => null);
      if (allPerEur) break;
    }
    const feed = composeAppFeed(parse<EuWeeklyFile>("v2/eu-weekly.json") ?? null, parse<{ notices: RegionalNotice[] }>("v2/regional.json")?.notices ?? [], parse<OfficialFile>("v2/official.json") ?? null, allPerEur, now);
    if (feed && !sameFeed({ latest: readJson("latest.json"), trends: readJson("trends.json") }, feed)) {
      files["latest.json"] = json(feed.latest);
      files["trends.json"] = JSON.stringify(feed.trends);
    }
    if (!allPerEur) console.log("App feed: no ALL/EUR rate available; Albania prices retain their original ALL amounts.");
  }

  const previousStatus = readJson<StatusFile>("v2/status.json");
  const status = nextStatus(previousStatus, reports, now);
  for (const [id, state] of Object.entries(previousStatus?.streams ?? {})) if (!status.streams[id]) status.streams[id] = state;
  files["v2/status.json"] = json(status);
  files["v2/sources.json"] = fs.readFileSync(path.join(dataDir, "v2", "sources.json"), "utf8");

  const written = publish(dataDir, files, ["latest.json", "history.json", "trends.json"]);
  const alerts = healthAlerts(status, reports, now);

  report(europeStatus === "SOURCE_DATE_CONFLICT" ? "SOURCE_DATE_CONFLICT" : written.length ? "UPDATED" : "UNCHANGED", [
    ...reports.map((r) => `- ${r.id}: ${r.status} — ${r.detail}`),
    written.length ? `Wrote: ${written.join(", ")}` : "No data files changed.",
    ...(conflict.length ? ["Conflict sample:", ...conflict.slice(0, 12).map((c) => `- ${c.country} ${c.fuel}: ${c.previous} → ${c.incoming}`)] : []),
    ...(alerts.length ? ["Health alerts:", ...alerts.map((a) => `- ${a}`)] : []),
  ]);
  output({
    // Legacy values drive the existing publication-date review issue.
    status: reports.find(r => r.id === "europe")?.status === "disabled" ? "RETIRED" : europeStatus === "SOURCE_DATE_CONFLICT" ? "SOURCE_DATE_CONFLICT" : europeStatus === "UPDATED" ? "UPDATED" : "UNCHANGED",
    conflict_count: String(conflict.length),
    conflict_sample: JSON.stringify(conflict.slice(0, 12)),
    eu_status: reports.find(r => r.id === "eu-weekly")?.status ?? "skipped",
    health_alerts: alerts.join("\n") || "none",
  });
  return { reports, written, alerts };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const arg = process.argv.find((a) => a.startsWith("--streams="));
  const only = arg ? new Set(arg.slice("--streams=".length).split(",").filter(Boolean)) : undefined;
  main({ now: new Date(), only, dataDir: DATA, reviewedDir: REVIEWED, fetchText, fetchBuffer }).catch((e) => {
    if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Fuel ingest: FAILED\n${e instanceof Error ? e.message : String(e)}\n`);
    console.error(e);
    process.exit(1);
  });
}
