import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { acceptedWeeks, referenceChange, referenceInfo, resolveWebReference, weeklyTrends, EU27_NAMES, type EuWeeklyFile } from "../src/models/webReference";
import { rankableMarkets, marketAverage, europeRank } from "../src/models/marketRanking";
import { marketDate } from "../src/models/marketDate";
import { getWeeklyDeltaEur } from "../src/models/trends";
import { baselineWeek, renderCountryWeekly, renderHomeWeekly, renderWeeklyReport, sameCoverageAverage, weeklyContext } from "../scripts/weeklyAnalysis";
import { NON_EU_MARKETS, WEB_REFERENCE } from "../src/config/webReference";
import accepted from "../../data/v2/eu-weekly.json";

const now = new Date("2026-12-11T12:00:00Z");
const monday = (n: number) => new Date(Date.UTC(2026, 11, 7) - n * 7 * 86_400_000).toISOString().slice(0, 10);
const week = (n: number, overrides: Record<string, Record<string, number>> = {}) => ({
  as_of: monday(n),
  countries: { ...Object.fromEntries(Object.keys(EU27_NAMES).map((code, i) => [code, { gasoline95: 1.5 + i / 100 + n / 1000, diesel: 1.7 + i / 100 - n / 1000 }])), ...overrides },
});
const file = (weeks: ReturnType<typeof week>[]): EuWeeklyFile => ({ schema: "karburanti.eu-weekly.v1", category: "national-reference", source_id: "eu-weekly-oil-bulletin", weeks });

test("EU-27 rows carry the Commission week; non-EU markets keep identity with no price, date or source", () => {
  const ref = resolveWebReference(NON_EU_MARKETS, file([week(0, { MT: { diesel: 1.21 } }), week(1)]), now);
  assert.equal(ref.as_of, "2026-12-07");
  assert.equal(ref.countries.length, 27 + NON_EU_MARKETS.length);
  assert.equal(new Set(ref.countries.map((r) => r.country)).size, ref.countries.length, "no duplicate identities");
  const greece = ref.countries.find((r) => r.country === "Greece")!;
  assert.equal(greece.source_as_of, "2026-12-07");
  assert.match(greece.source ?? "", /European Commission/);
  const malta = ref.countries.find((r) => r.country === "Malta")!;
  assert.equal(malta.gasoline95_eur, null, "a missing fuel stays null");
  assert.equal(malta.diesel_eur, 1.21);
  for (const name of ["Albania", "Kosovo", "United Kingdom", "Switzerland", "Serbia"]) {
    const row = ref.countries.find((r) => r.country === name)!;
    assert.deepEqual([row.gasoline95_eur, row.diesel_eur, row.lpg_eur, row.source, row.source_as_of], [null, null, null, undefined, undefined]);
    assert.deepEqual(marketDate(row, ref.as_of), { status: "unavailable" }, `${name} must not inherit the EU week`);
  }
});

test("rankings and averages are EU-27 only and exclude markets without a reference", () => {
  const ref = resolveWebReference(NON_EU_MARKETS, file([week(0), week(1)]), now);
  const ranked = rankableMarkets(ref, "diesel");
  assert.equal(ranked.length, 27);
  assert.ok(ranked.every((r) => Object.values(EU27_NAMES).includes(r.country)));
  assert.equal(europeRank(ranked, ref.countries.find((r) => r.country === "Albania"), "diesel"), null);
  assert.ok(Math.abs(marketAverage(ranked)! - ranked.reduce((s, r) => s + r.price, 0) / 27) < 1e-12);
});

test("malformed, future and non-Monday weeks are dropped, never repaired", () => {
  const bad = file([{ as_of: "2026-12-14", countries: week(0).countries }, { as_of: "2026-12-08", countries: week(0).countries }, week(1), { as_of: monday(2), countries: { GR: { diesel: 42 }, UK: { diesel: 1.9 } } }]);
  const weeks = acceptedWeeks(bad, now);
  assert.deepEqual(weeks.map((w) => w.as_of), [monday(1), monday(2)]);
  assert.deepEqual(weeks[1].countries, { GR: {} }, "out-of-range values and non-EU codes are not accepted");
  assert.equal(resolveWebReference(NON_EU_MARKETS, { ...bad, schema: "other" }, now).as_of, "");
  assert.equal(referenceInfo(file([week(2)]), now).stale, true, "a week older than ten days is delayed");
  assert.equal(referenceInfo(file([week(0)]), now).stale, false);
});

test("weekly trends and 30/90-day changes use dated Commission baselines", () => {
  const data = file(Array.from({ length: 14 }, (_, n) => week(n)));
  const trends = weeklyTrends(data, now)!;
  assert.equal(trends.dates.length, 14);
  assert.deepEqual([trends.dates[0], trends.dates.at(-1)], ["2026-09-07", "2026-12-07"]);
  assert.ok(Math.abs(getWeeklyDeltaEur(trends, "Austria", "diesel")! - 0.001) < 1e-9);
  const d30 = referenceChange(data, "Austria", "diesel", 30, now)!;
  assert.equal(d30.baseline, "2026-11-02");
  const d90 = referenceChange(data, "Austria", "diesel", 90, now)!;
  assert.equal(d90.baseline, "2026-09-07");
  assert.equal(referenceChange(file([week(0), week(1), week(2)]), "Austria", "diesel", 90, now)!.baseline, null, "a short series says so");
  assert.equal(referenceChange(data, "Albania", "diesel", 30, now), null);
});

test("weekly analysis: same-coverage averages, EU-only report, no section for non-EU pages", () => {
  const ctx = weeklyContext(file([week(0, { CY: {} as Record<string, number> }), week(1)]), now);
  assert.equal(baselineWeek(ctx, 7)?.as_of, monday(1));
  assert.equal(sameCoverageAverage(ctx.weeks, "diesel")!.markets, 26, "a member state missing in either week is left out of both");
  assert.equal(renderCountryWeekly(ctx, { dataCountryName: "Albania", label: "Albania" }), "");
  assert.match(renderCountryWeekly(ctx, { dataCountryName: "Greece", label: "Greece" }), /Greece weekly fuel reference history/);
  assert.match(renderHomeWeekly(ctx, "en"), /does not cover Albania or Kosovo/);
  assert.match(renderHomeWeekly(ctx, "sq"), /nuk përfshin Shqipërinë dhe Kosovën/);
  const report = renderWeeklyReport(ctx, new Map([["Greece", "greece"]]));
  assert.match(report, /id="market-diesel"/);
  assert.match(report, /90 days: not enough accepted weeks/);
  assert.ok(!/Albania €|Kosovo €/.test(report));
});

test("the published site reference is built from the accepted bulletin and never from the legacy aggregator file", () => {
  const latest = (accepted as EuWeeklyFile).weeks[0];
  assert.equal(WEB_REFERENCE.as_of, latest.as_of);
  assert.equal(WEB_REFERENCE.countries.find((r) => r.country === "France")?.diesel_eur, latest.countries.FR.diesel);
  const files: string[] = [];
  const walk = (dir: string) => { for (const name of readdirSync(dir)) { const p = join(dir, name); if (statSync(p).isDirectory()) walk(p); else if (/\.(ts|tsx)$/.test(name)) files.push(p); } };
  walk(resolve(import.meta.dirname, "../src"));
  for (const path of files) assert.ok(!/data\/(latest|history|trends)\.json/.test(readFileSync(path, "utf8")), `${path} must not bundle legacy aggregator data`);
});
