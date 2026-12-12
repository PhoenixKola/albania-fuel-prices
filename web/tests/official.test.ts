import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import official from "../../data/v2/official.json";
import latest from "../../data/latest.json";
import { marketOfficial, OFFICIAL, readOfficial, regulationStatus, type OfficialFile } from "../src/models/official";
import { regulationStatus as ingestStatus, OFFICIAL_POLICY } from "../../ingest/v2/contracts";
import { OfficialRegulationView } from "../src/components/fuel/OfficialRegulationCard";
import { europeRank, excludedMarkets, rankableMarkets } from "../src/models/marketRanking";
import type { LatestEurope } from "../src/models/fuel";

const file = OFFICIAL!;
const decision = file.markets.AL.ceilings[0];

test("the published official file passes the reader; anything else shows no figures", () => {
  assert.ok(OFFICIAL);
  assert.equal(readOfficial({ ...official, schema: "karburanti.official.v2" }), null);
  const tampered = structuredClone(official) as OfficialFile;
  tampered.markets.AL.ceilings[0].prices[0].amount = "211,5";
  assert.equal(readOfficial(tampered), null);
  assert.equal(readOfficial(null), null);
});

test("web status mirrors the ingest status for every boundary", () => {
  const record = { effective_from: "2026-10-10T12:30:00+02:00", expires_at: null, superseded_by: null };
  const cases: Array<[typeof record & { expires_at: string | null; superseded_by: string | null }, string | null, string]> = [
    [record, "2026-10-12", "2026-10-12T09:00:00Z"],
    [record, "2026-10-12", "2026-11-12T09:00:00Z"],
    [record, "2026-10-01", "2026-10-12T09:00:00Z"],
    [record, null, "2026-10-12T09:00:00Z"],
    [record, "2026-10-10", "2026-10-10T09:00:00Z"],
    [{ ...record, superseded_by: "X" }, "2026-10-12", "2026-10-12T09:00:00Z"],
    [{ ...record, expires_at: "2026-10-11T00:00:00+02:00" }, "2026-10-12", "2026-10-12T09:00:00Z"],
  ];
  for (const [r, checked, now] of cases) assert.equal(regulationStatus(r, checked, new Date(now), file.policy), ingestStatus(r, checked, new Date(now), OFFICIAL_POLICY), `${checked} ${now}`);
});

test("an old Albanian decision is a dated record without a 50 L figure; a fresh one is current with one", () => {
  const stale = marketOfficial("AL", new Date("2026-12-11T09:00:00Z"))!;
  assert.equal(stale.kind, "ceiling");
  assert.equal(stale.status, "unconfirmed");
  const html = renderToStaticMarkup(createElement(OfficialRegulationView, { view: stale, lang: "en" }));
  assert.match(html, /validity not confirmed/);
  assert.match(html, /not a guaranteed station price/);
  assert.match(html, /effective 10 October 2026, at 12:30/);
  assert.doesNotMatch(html, /50 L/);
  assert.match(html, new RegExp(decision.source_url.replace(/[.?]/g, "\\$&")));

  const fresh = { ...file, markets: { ...file.markets, AL: { ...file.markets.AL, checked_on: "2026-10-12" } } };
  const current = marketOfficial("AL", new Date("2026-10-12T09:00:00Z"), fresh)!;
  assert.equal(current.status, "current");
  const sq = renderToStaticMarkup(createElement(OfficialRegulationView, { view: current, lang: "sq" }));
  assert.match(sq, /Në fuqi/);
  assert.match(sq, /50 L/);
  assert.match(sq, /10\D550 lekë \(nafta\)/);
  assert.doesNotMatch(sq, /wholesale|shumicë<\/dt>/);
});

test("the Kosovo margin rule is explanatory text, never a price figure", () => {
  const view = marketOfficial("XK", new Date("2026-12-11T09:00:00Z"))!;
  assert.equal(view.kind, "rule");
  assert.equal(view.status, "unconfirmed");
  const en = renderToStaticMarkup(createElement(OfficialRegulationView, { view, lang: "en" }));
  assert.match(en, /€0\.12\/L above the average supply price/);
  assert.match(en, /not a pump price/);
  assert.doesNotMatch(en, /<dl/);
  const sq = renderToStaticMarkup(createElement(OfficialRegulationView, { view, lang: "sq" }));
  assert.match(sq, /0,12 €\/L/);
  assert.equal(marketOfficial("XK", new Date("2026-12-11"), null), null);
});

test("carried-forward markets stay out of rankings, averages and cheapest", () => {
  const live = latest as LatestEurope;
  const data: LatestEurope = { ...live, countries: live.countries.map((r) => r.country === "Kosovo" ? { ...r, provenance: "historical-fallback" as const } : r.country === "Albania" ? { country: "Albania", gasoline95_eur: 1.8, diesel_eur: 2, lpg_eur: 0.7 } : r) };
  const kosovo = data.countries.find((r) => r.country === "Kosovo")!;
  assert.equal(kosovo.provenance, "historical-fallback");
  const markets = rankableMarkets(data, "diesel");
  assert.ok(!markets.some((m) => m.country === "Kosovo"));
  assert.ok(markets.length >= 25);
  assert.deepEqual(markets.map((m) => m.price), [...markets.map((m) => m.price)].sort((a, b) => a - b));
  assert.equal(europeRank(markets, kosovo, "diesel"), null);
  assert.ok(excludedMarkets(data, "diesel").includes("Kosovo"));
  const albania = data.countries.find((r) => r.country === "Albania")!;
  assert.equal(europeRank(markets, albania, "diesel"), markets.findIndex((m) => m.country === "Albania") + 1);
});
