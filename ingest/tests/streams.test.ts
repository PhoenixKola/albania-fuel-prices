import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "fs";
import os from "os";
import path from "path";
import { fileURLToPath } from "url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
import { parseCustomsDecision, parseCustomsIndex, tiraneOffset } from "../providers/alCustoms";
import { fuelAnnouncementsSince, newestNewsSitemap } from "../providers/xkMinti";
import { bulletinDate, parseBulletinWorkbook } from "../providers/euOilBulletin";
import { parseKosovoFromFuelo, parseTollsEurope } from "../providers/europeTables";
import { regulationStatus, validateRule, type MarginRule } from "../v2/contracts";
import { chainSupersession, runAlbaniaDecisions, runKosovoRules } from "../streams/official";
import { runEuWeekly } from "../streams/euWeekly";
import { composeLegacy, type HistoryEurope, type LatestEurope } from "../streams/legacy";
import { buildTrends } from "../trends";
import { euBulletinAlertDays, healthAlerts, nextStatus } from "../v2/publish";
import { main } from "../run";
import { acceptRecord } from "../review";

const fx = (name: string) => path.join(HERE, "fixtures", name);
const read = (name: string) => fs.readFileSync(fx(name), "utf8");
const now = new Date("2026-12-11T09:00:00Z");

test("Customs decisions parse into native ALL wholesale and retail ceilings with Tirana offset", () => {
  const nr6 = parseCustomsDecision(read("al-decision-nr6.html"), "https://www.dogana.gov.al/d/172/0/0/1747/x", now);
  assert.equal(nr6.id, "AL-BT-2026-10-10-006");
  assert.equal(nr6.effective_from, "2026-10-10T12:30:00+02:00");
  assert.deepEqual(nr6.prices.map((p) => `${p.scope}:${p.fuel}:${p.amount}:${p.currency}`), ["wholesale:diesel:199:ALL", "wholesale:gasoline:183:ALL", "retail:diesel:211:ALL", "retail:gasoline:195:ALL"]);
  assert.equal(nr6.expires_at, null, "no stated end date is not a fabricated expiry");
  // Benzinë has no octane grade in the decision; it must never be mapped to gasoline95.
  assert.ok(nr6.prices.every((p) => p.fuel !== "gasoline95"));
  const nr5 = parseCustomsDecision(read("al-decision-nr5.html"), "https://www.dogana.gov.al/d/172/0/0/1744/x", now);
  assert.equal(nr5.prices.find((p) => p.scope === "retail" && p.fuel === "diesel")?.amount, "213");
  const nr4 = parseCustomsDecision(read("al-decision-nr4.html"), "https://www.dogana.gov.al/d/172/0/0/1741/x", now);
  assert.deepEqual(nr4.prices.filter((p) => p.scope === "retail").map((p) => p.amount), ["217", "193"]);
  assert.equal(nr4.effective_from, "2026-10-08T12:00:00+02:00");
  assert.equal(tiraneOffset("2026-11-02", "12:00"), "+01:00");
});

test("ambiguous or changed decision pages fail closed", () => {
  const page = read("al-decision-nr6.html");
  assert.throws(() => parseCustomsDecision(page.replace("Shitja me pakic&euml;", "Tjet&euml;r"), "https://x.al/", now), /ambiguous/);
  assert.throws(() => parseCustomsDecision(page.replace("211 lek", "150 lek"), "https://x.al/", now), /inconsistent/);
  assert.throws(() => parseCustomsDecision(page.replace("deri n&euml; nj&euml; njoftim t&euml; dyt&euml;", "deri m&euml; 31.12.2026"), "https://x.al/", now), /validity/);
  assert.throws(() => parseCustomsDecision(page.replace(/Gazoil:&nbsp;199[^<]*<br \/>/, ""), "https://x.al/", now), /expected 4/);
  const index = parseCustomsIndex(read("al-index.html"));
  assert.equal(index[0].titleDate, "2026-10-10");
  assert.ok(index.every((e) => e.url.startsWith("https://www.dogana.gov.al/d/172/")));
});

test("official status: current, unconfirmed after a missed recheck or old decision, superseded, expired", () => {
  const record = { effective_from: "2026-12-05T12:00:00+01:00", expires_at: null, superseded_by: null };
  assert.equal(regulationStatus(record, "2026-12-10", now), "current");
  assert.equal(regulationStatus(record, "2026-12-01", now), "unconfirmed");
  assert.equal(regulationStatus(record, null, now), "unconfirmed");
  assert.equal(regulationStatus({ ...record, effective_from: "2026-10-10T12:30:00+02:00" }, "2026-12-10", now), "unconfirmed");
  assert.equal(regulationStatus({ ...record, superseded_by: "next" }, "2026-12-10", now), "superseded");
  assert.equal(regulationStatus({ ...record, expires_at: "2026-12-08T00:00:00Z" }, "2026-12-10", now), "expired");
  const chained = chainSupersession([{ id: "a", superseded_by: null, d: "2026-10-09" }, { id: "b", superseded_by: null, d: "2026-10-10" }], (r) => r.d);
  assert.deepEqual(chained.map((r) => [r.id, r.superseded_by]), [["b", null], ["a", "b"]]);
});

test("Albania stream accepts new decisions, keeps checked_on stable between refreshes and quarantines unparsable pages", async () => {
  const pages: Record<string, string> = {
    "https://www.dogana.gov.al/c/172/njoftime": read("al-index.html"),
  };
  const fetchText = async (url: string) => {
    if (pages[url]) return pages[url];
    if (url.includes("/1747/")) return read("al-decision-nr6.html");
    if (url.includes("/1744/")) return read("al-decision-nr5.html");
    throw new Error(`unexpected ${url}`);
  };
  const first = await runAlbaniaDecisions(undefined, [], async (url) => url.includes("/1741/") ? "<html>layout changed</html>" : fetchText(url), now);
  assert.equal(first.outcome.status, "updated", "an older unparsable page is not an alert");
  assert.match(first.outcome.detail, /Skipped 1 older/);
  const newerBroken = await runAlbaniaDecisions(undefined, [], async (url) => url.includes("/1747/") ? "<html>layout changed</html>" : fetchText(url), now);
  assert.equal(newerBroken.outcome.status, "quarantined");
  assert.equal(newerBroken.regulation.checked_on, null);
  assert.equal(first.regulation.ceilings[0].id, "AL-BT-2026-10-10-006");
  assert.equal(first.regulation.ceilings[1].superseded_by, "AL-BT-2026-10-10-006");
  assert.ok(first.regulation.checked_on, "an older unparsable page does not unconfirm the newest decision");

  const settled = { ...first.regulation, ceilings: first.regulation.ceilings, checked_on: "2026-12-09" };
  const known = new Set(settled.ceilings.map((c) => c.source_url));
  // The index still lists the older pages; they are not refetched once a newer decision is known.
  const second = await runAlbaniaDecisions(settled, [], fetchText, now);
  assert.equal(second.outcome.status, "unchanged");
  assert.match(second.outcome.alert ?? "", /no Board decision since 2026-10-10/, "a long silence in the Customs list is reported as a discovery gap");
  assert.match(second.outcome.detail, /^Discovery gap/);
  const recent = await runAlbaniaDecisions(settled, [], fetchText, new Date("2026-10-20T12:00:00Z"));
  assert.equal(recent.outcome.alert, undefined);
  assert.equal(second.regulation.checked_on, "2026-12-09", "a healthy check does not rewrite the file daily");
  assert.equal(known.size, second.regulation.ceilings.length);

  const offline = await runAlbaniaDecisions(settled, [], async () => { throw new Error("offline"); }, now);
  assert.equal(offline.outcome.status, "unavailable");
  assert.equal(offline.regulation.checked_on, "2026-12-09");
});

const minti: MarginRule = validateRule({
  id: "XK-MINTI-2026-12-07", market: "XK", category: "margin-rule", authority: "MINTI",
  source_url: "https://minti.rks-gov.net/news/minti-vendos-cmimet-tavan-per-produktet-e-naftes-ne-mbrojtje-te-konsumatoreve/",
  published_at: "2026-12-07T15:18:59+01:00", effective_from: null, expires_at: null, temporary: true,
  scope_text: "Petroleum products used in transport",
  margins: [{ scope: "wholesale", basis: "average supply price", amount: "0.02", currency: "EUR", unit: "L" }, { scope: "retail", basis: "average supply price", amount: "0.12", currency: "EUR", unit: "L" }],
  superseded_by: null,
  verification: { method: "reviewed-import", verified_at_utc: "2026-12-11T08:00:00.000Z", evidence_url: "https://minti.rks-gov.net/news/minti-vendos-cmimet-tavan-per-produktet-e-naftes-ne-mbrojtje-te-konsumatoreve/", reviewer: "test" },
});

test("Kosovo margin rule: discovery flags newer fuel posts for review and never imports them", async () => {
  const index = `<sitemapindex><sitemap><loc>https://minti.rks-gov.net/news-sitemap5.xml</loc><lastmod>2026-11-01T00:00:00+00:00</lastmod></sitemap><sitemap><loc>https://minti.rks-gov.net/news-sitemap6.xml</loc><lastmod>2026-12-10T00:00:00+00:00</lastmod></sitemap></sitemapindex>`;
  assert.equal(newestNewsSitemap(index), "https://minti.rks-gov.net/news-sitemap6.xml");
  const quiet = `<urlset><url><loc>${minti.source_url}</loc><lastmod>2026-12-07T14:19:03+00:00</lastmod></url><url><loc>https://minti.rks-gov.net/news/takim-me-bizneset/</loc><lastmod>2026-12-09T10:00:00+00:00</lastmod></url></urlset>`;
  const fetchQuiet = async (url: string) => url.endsWith("sitemap_index.xml") ? index : quiet;
  const ok = await runKosovoRules(undefined, [minti], fetchQuiet, now);
  assert.equal(ok.outcome.status, "updated");
  assert.equal(ok.regulation.checked_on, "2026-12-11");
  assert.equal(regulationStatus(ok.regulation.rules[0], ok.regulation.checked_on, now), "unconfirmed");

  const busy = quiet.replace("</urlset>", `<url><loc>https://minti.rks-gov.net/news/minti-ndryshon-marzhat-e-naftes/</loc><lastmod>2026-12-10T12:00:00+00:00</lastmod></url></urlset>`);
  const flagged = await runKosovoRules(ok.regulation, [minti], async (url) => url.endsWith("sitemap_index.xml") ? index : busy, now);
  assert.equal(flagged.outcome.status, "quarantined");
  assert.equal(flagged.regulation.checked_on, null, "an unreviewed newer announcement unconfirms the rule");
  assert.equal(flagged.regulation.rules.length, 1, "news is never auto-imported");
  assert.deepEqual(fuelAnnouncementsSince(busy, minti.published_at).map((c) => c.url), [minti.source_url, "https://minti.rks-gov.net/news/minti-ndryshon-marzhat-e-naftes/"]);
});

test("EU bulletin: EUR/1000 L to EUR/L, Monday date, same-week revision quarantined", async () => {
  const xlsx = fs.readFileSync(fx("eu-weekly-2026-12-07.xlsx"));
  const week = parseBulletinWorkbook(xlsx, now);
  assert.equal(week.as_of, "2026-12-07");
  assert.deepEqual(week.countries.BE, { gasoline95: 1.699, diesel: 2.121, lpg: 1.003 });
  assert.equal(week.countries.AT.lpg, undefined, "a blank LPG cell stays missing, never zero");
  assert.equal(Object.keys(week.countries).length, 27);
  assert.throws(() => parseBulletinWorkbook(Buffer.from("not a zip")), /zip/);
  assert.throws(() => parseBulletinWorkbook(xlsx, new Date("2026-12-06T00:00:00Z")), /past Monday/);

  const page = `<a href="/document/download/264c2d0f-f161-4ea3-a777-78faae59bea0_en?filename=Weekly%20Oil%20Bulletin%20Weekly%20prices%20with%20Taxes%20-%202026-09-21.xlsx">x</a>`;
  const first = await runEuWeekly(undefined, async () => page, async () => xlsx, now);
  assert.equal(first.outcome.status, "updated");
  const again = await runEuWeekly(first.file, async () => page, async () => xlsx, now);
  assert.equal(again.outcome.status, "unchanged");
  const tampered = { ...first.file!, weeks: [{ ...first.file!.weeks[0], countries: { ...first.file!.weeks[0].countries, BE: { diesel: 2 } } }] };
  const revision = await runEuWeekly(tampered, async () => page, async () => xlsx, now);
  assert.equal(revision.outcome.status, "quarantined");
  assert.equal(revision.file, tampered);
});

test("tolls.eu div table maps by ISO code to the legacy names, drops Kosovo and new markets, rejects bad cells", () => {
  const parsed = parseTollsEurope(read("tolls-structure.html"));
  assert.equal(parsed.as_of, "2026-12-07");
  assert.deepEqual(parsed.countries.map((c) => c.country), ["Albania", "Netherlands", "Turkey"]);
  assert.deepEqual(parsed.countries[0], { country: "Albania", gasoline95_eur: 1.11, diesel_eur: 1.22, lpg_eur: 0.55 });
  assert.equal(parsed.countries[2].diesel_eur, null, "out-of-range value is dropped, not rounded");
});

test("Fuelo zero placeholder rows are not a Kosovo reading", () => {
  const zero = `<table><tr><td>11.12.2026</td><td><span>0,00&nbsp;&euro;</span></td><td>0,00 €</td><td>—</td></tr></table>`;
  assert.equal(parseKosovoFromFuelo(zero), null);
  const real = `<table><tr><td>10.12.2026</td><td>1,412 €</td><td>1,609 €</td><td>—</td></tr></table>`;
  assert.equal(parseKosovoFromFuelo(real)?.diesel_eur, 1.609);
});

const rows = (source: string, value: number) => Array.from({ length: 22 }, (_, i) => ({ country: i === 0 ? "Albania" : i === 1 ? "Andorra" : `Market ${i}`, gasoline95_eur: value, diesel_eur: value, lpg_eur: null }));
const kosovoOld = { country: "Kosovo", gasoline95_eur: 1.412, diesel_eur: 1.609, lpg_eur: null, last_observed_at: "2026-10-20", provenance: "historical-fallback" as const };
const previousLatest: LatestEurope = { region: "Europe", as_of: "2026-12-07", source: "cargopedia.net", source_url: "https://c", fetched_at_utc: "2026-12-09T00:00:00Z", unit: "EUR_per_liter", countries: [...rows("c", 2), kosovoOld] };
const history: HistoryEurope = { region: "Europe", unit: "EUR_per_liter", series: [{ as_of: "2026-12-01", source: "cargopedia.net", countries: rows("c", 1.9) }, { as_of: "2026-12-07", source: "cargopedia.net", countries: rows("c", 2) }] };

test("Europe unavailable but Kosovo newer: Kosovo advances on its own date; Europe table untouched", () => {
  const kosovo = { country: "Kosovo", gasoline95_eur: 1.45, diesel_eur: 1.62, lpg_eur: null, source: "fuelo.net", source_url: "https://f", source_as_of: "2026-12-10" };
  const out = composeLegacy(previousLatest, history, null, kosovo, now)!;
  assert.equal(out.changed, true);
  assert.equal(out.latest.as_of, "2026-12-07");
  assert.equal(out.latest.fetched_at_utc, previousLatest.fetched_at_utc, "no fake freshness for an unchanged table");
  assert.equal(out.latest.countries.find((c) => c.country === "Kosovo")?.source_as_of, "2026-12-10");
  assert.equal(out.history.series.length, 2);
  const none = composeLegacy(previousLatest, history, null, null, now)!;
  assert.equal(none.changed, false);
  assert.equal(none.latest.countries.find((c) => c.country === "Kosovo")?.provenance, "historical-fallback");
});

test("provider switch: dropped market carried as historical, trends restart after the break", () => {
  const next = { source: "tolls.eu", url: "https://t", as_of: "2026-12-14", countries: rows("t", 2.1).filter((r) => r.country !== "Andorra") };
  const out = composeLegacy(previousLatest, history, next, null, now)!;
  const andorra = out.latest.countries.find((c) => c.country === "Andorra")!;
  assert.equal(andorra.provenance, "historical-fallback");
  assert.equal(andorra.last_observed_at, "2026-12-07");
  assert.equal(out.history.series.at(-1)!.countries.some((c) => c.country === "Andorra"), false, "carried row is not a new observation");
  assert.deepEqual(out.trends.dates, ["2026-12-14"], "no trend spans two providers");
  const trend = buildTrends({ ...history, series: [...history.series, { as_of: "2026-12-14", source: "cargopedia.net", countries: rows("c", 2.1) }] });
  assert.deepEqual(trend.dates, ["2026-12-01", "2026-12-07", "2026-12-14"]);
});

test("status transitions only move `since` on a state change and raise a health alert after the threshold", () => {
  const day1 = nextStatus(undefined, [{ id: "europe", status: "unavailable", detail: "x", sourceDate: "2026-12-07" }], new Date("2026-12-10T06:00:00Z"));
  const day4 = nextStatus(day1, [{ id: "europe", status: "unavailable", detail: "x", sourceDate: "2026-12-07" }], new Date("2026-12-13T06:00:00Z"));
  assert.equal(day4.streams.europe.since, "2026-12-10");
  assert.ok(healthAlerts(day4, [{ id: "europe", status: "unavailable", detail: "x", sourceDate: "2026-12-07" }], new Date("2026-12-13T06:00:00Z")).some((a) => a.includes("unavailable since 2026-12-10")));
  const healthy = nextStatus(day4, [{ id: "europe", status: "updated", detail: "y", sourceDate: "2026-12-13" }], new Date("2026-12-13T06:00:00Z"));
  assert.equal(healthy.streams.europe.status, "ok");
  const quiet = nextStatus(healthy, [{ id: "europe", status: "unchanged", detail: "z", sourceDate: "2026-12-13" }], new Date("2026-12-14T06:00:00Z"));
  assert.deepEqual(quiet, healthy, "a healthy day does not change status.json");
});

test("the weekly bulletin can be stale even when the provider responds successfully", () => {
  const now = new Date("2026-11-19T10:00:00Z");
  const reports = [{ id: "eu-weekly", status: "unchanged" as const, sourceDate: "2026-11-09", detail: "same week" }];
  assert.match(healthAlerts(nextStatus(undefined, reports, now), reports, now).join("\n"), /newest accepted bulletin.*2026-11-09/);
});

test("the Christmas bulletin gap does not raise a stale-bulletin alert", () => {
  const alerts = (date: string, at: string) => {
    const now = new Date(at), reports = [{ id: "eu-weekly", status: "unchanged" as const, sourceDate: date, detail: "same week" }];
    return healthAlerts(nextStatus(undefined, reports, now), reports, now).join("\n");
  };
  assert.doesNotMatch(alerts("2026-12-14", "2027-01-08T10:00:00Z"), /newest accepted bulletin/);
  assert.match(alerts("2026-12-14", "2027-01-10T10:00:00Z"), /newest accepted bulletin/);
  assert.equal(euBulletinAlertDays(new Date("2027-01-21T00:00:00Z")), 10);
});

test("end to end: Europe providers all fail, official and EU streams still publish; reviewed import is idempotent", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ks-ingest-"));
  const dataDir = path.join(root, "data");
  const reviewedDir = path.join(root, "accepted");
  fs.mkdirSync(path.join(dataDir, "v2"), { recursive: true });
  fs.copyFileSync(path.join(HERE, "..", "..", "data", "v2", "sources.json"), path.join(dataDir, "v2", "sources.json"));
  fs.writeFileSync(path.join(dataDir, "latest.json"), JSON.stringify(previousLatest));
  fs.writeFileSync(path.join(dataDir, "history.json"), JSON.stringify(history));

  const candidate = path.join(root, "rule.json");
  const { verification: _v, ...raw } = minti;
  fs.writeFileSync(candidate, JSON.stringify(raw));
  assert.throws(() => acceptRecord(candidate, " ", now, reviewedDir), /reviewer/);
  assert.equal(acceptRecord(candidate, "Karburanti Sot team", now, reviewedDir).changed, true);
  assert.equal(acceptRecord(candidate, "Karburanti Sot team", now, reviewedDir).changed, false);

  const xlsx = fs.readFileSync(fx("eu-weekly-2026-12-07.xlsx"));
  const requested: string[] = [];
  const fetchText = async (url: string) => {
    requested.push(url);
    if (url.includes("njoftime")) return read("al-index.html");
    if (url.includes("/1747/")) return read("al-decision-nr6.html");
    if (url.includes("/1744/")) return read("al-decision-nr5.html");
    if (url.includes("/1741/")) throw new Error("HTTP 500");
    if (url.endsWith("sitemap_index.xml")) return `<sitemapindex><sitemap><loc>https://minti.rks-gov.net/news-sitemap6.xml</loc><lastmod>2026-12-10T00:00:00+00:00</lastmod></sitemap></sitemapindex>`;
    if (url.includes("news-sitemap")) return `<urlset><url><loc>${minti.source_url}</loc><lastmod>2026-12-07T14:19:03+00:00</lastmod></url></urlset>`;
    if (url.includes("weekly-oil-bulletin")) return `<a href="/document/download/264c2d0f-f161-4ea3-a777-78faae59bea0_en?filename=Weekly%20Oil%20Bulletin%20Weekly%20prices%20with%20Taxes%20-%202026-09-21.xlsx">x</a>`;
    throw new Error(`unexpected ${url}`);
  };
  const result = await main({ now, dataDir, reviewedDir, fetchText, fetchBuffer: async () => xlsx });
  assert.ok(!requested.some(url => /cargopedia|tolls\.eu|fuelo/.test(url)), "providers without redistribution permission are not fetched");
  assert.equal(result.reports.find((r) => r.id === "europe")?.status, "disabled");
  assert.ok(!result.alerts.some((a) => a.includes("**europe**")), "a retired legacy stream is not an actionable alert");
  const appFeed = JSON.parse(fs.readFileSync(path.join(dataDir, "latest.json"), "utf8"));
  assert.equal(appFeed.source, "European Commission Weekly Oil Bulletin", "the app feed is rebuilt from the licensed EU stream");
  assert.equal(appFeed.as_of, "2026-12-07");
  const appAlbania = appFeed.countries.find((row: { country: string }) => row.country === "Albania");
  assert.equal(appAlbania.diesel_eur, null);
  assert.ok(appAlbania.regional_notice.prices.diesel > 0, "Albania retains native amounts without an ALL/EUR rate");
  const official = JSON.parse(fs.readFileSync(path.join(dataDir, "v2", "official.json"), "utf8"));
  assert.equal(official.markets.AL.ceilings[0].id, "AL-BT-2026-10-10-006");
  assert.equal(official.markets.XK.rules[0].verification.reviewer, "Karburanti Sot team");
  assert.equal(JSON.parse(fs.readFileSync(path.join(dataDir, "v2", "eu-weekly.json"), "utf8")).weeks[0].as_of, "2026-12-07");
  const manifest = JSON.parse(fs.readFileSync(path.join(dataDir, "v2", "manifest.json"), "utf8"));
  assert.deepEqual(Object.keys(manifest.files).sort(), ["eu-weekly", "official", "sources", "status"]);
  for (const entry of Object.values(manifest.files) as Array<{ path: string; bytes: number }>) assert.equal(fs.statSync(path.join(root, entry.path)).size, entry.bytes);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dataDir, "latest.json"), "utf8")).source, "European Commission Weekly Oil Bulletin");
  assert.equal(fs.readdirSync(path.join(dataDir, "v2")).some((n) => n.includes(".tmp")), false);

  const rerun = await main({ now, dataDir, reviewedDir, fetchText, fetchBuffer: async () => xlsx });
  assert.deepEqual(rerun.written, [], "an identical second run writes nothing");
  fs.rmSync(root, { recursive: true, force: true });
});

test("EU bulletin accepts ISO text and Excel serials but rejects invalid or future weeks", () => {
  const now = new Date("2026-12-17T08:00:00Z");
  assert.equal(bulletinDate("2026-12-14", now), "2026-12-14");
  assert.equal(bulletinDate(String(Date.UTC(2026, 11, 14) / 86400000 + 25569), now), "2026-12-14");
  for (const bad of ["2026-12-21", "2026-12-15", "2026-02-30", "14/12/26", "", undefined]) {
    assert.throws(() => bulletinDate(bad, now));
  }
});
