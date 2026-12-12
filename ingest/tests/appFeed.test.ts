import test from "node:test";
import assert from "node:assert/strict";
import { composeAppFeed, parseAllPerEur, sameFeed } from "../streams/appFeed";
import type { EuWeeklyFile } from "../v2/contracts";
import type { RegionalNotice } from "../v2/regional";

const codes = ["AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL"];
const week = (as_of: string, base: number) => ({ as_of, countries: Object.fromEntries(codes.map((code, i) => [code, { gasoline95: base + i / 100, diesel: base + 0.1 }])) });
const eu = { schema: "karburanti.eu-weekly.v1", category: "national-reference", source_id: "eu-weekly-oil-bulletin", methodology: "", weeks: [week("2026-12-07", 1.7), week("2026-11-30", 1.6)] } as EuWeeklyFile;
const notice = (market: "AL" | "XK", date: string, currency: "ALL" | "EUR", prices: RegionalNotice["prices"]): RegionalNotice => ({ market, date, tier: "reported-ceiling", daily: false, scope: "retail", currency, unit: "L", prices, sources: [{ publisher: "Shqiptarja.com", url: "https://shqiptarja.com/x" }], reviewedOn: date });

test("builds the app feed from the EU bulletin plus dated Albania and Kosovo notices", () => {
  const now = new Date("2026-12-12T08:00:00Z");
  const regional = [notice("AL", "2026-12-11", "ALL", { diesel: "185", gasoline: "163", lpg: "65" }), notice("AL", "2026-10-10", "ALL", { diesel: "211" }), notice("XK", "2026-12-09", "EUR", { diesel: "1.61", gasoline: "1.35" })];
  const feed = composeAppFeed(eu, regional, null, 100, now)!;
  assert.equal(feed.latest.as_of, "2026-12-07");
  assert.equal(feed.latest.source, "European Commission Weekly Oil Bulletin");
  assert.deepEqual(feed.latest.countries.find(row => row.country === "Albania"), { country: "Albania", gasoline95_eur: 1.63, diesel_eur: 1.85, lpg_eur: 0.65, source: "Shqiptarja.com", source_url: "https://shqiptarja.com/x", source_as_of: "2026-12-11" });
  assert.equal(feed.latest.countries.find(row => row.country === "Kosovo")?.diesel_eur, 1.61);
  assert.equal(feed.latest.countries.find(row => row.country === "Czechia")?.lpg_eur, null);
  assert.deepEqual(feed.trends.dates, ["2026-11-30", "2026-12-07"]);
  assert.deepEqual(feed.trends.countries.Austria.gasoline95, [1.6, 1.7]);
  assert.ok(sameFeed({ latest: { ...feed.latest, fetched_at_utc: "x" }, trends: { ...feed.trends, generated_at_utc: "y" } }, feed));
});

test("omits Albania without a sane exchange rate and rejects a thin bulletin week", () => {
  const now = new Date("2026-12-12T08:00:00Z");
  const feed = composeAppFeed(eu, [notice("AL", "2026-12-11", "ALL", { diesel: "185" })], null, null, now)!;
  assert.ok(!feed.latest.countries.some(row => row.country === "Albania"));
  assert.equal(composeAppFeed({ ...eu, weeks: [{ as_of: "2026-12-07", countries: { AT: { diesel: 2 } } }] }, [], null, 100, now), null);
  assert.equal(parseAllPerEur('{"eur":{"all":97.4}}'), 97.4);
  assert.equal(parseAllPerEur('{"eur":{"all":5}}'), null);
});
