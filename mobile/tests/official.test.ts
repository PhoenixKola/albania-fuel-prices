import { test } from "node:test";
import assert from "node:assert/strict";
import official from "../../data/v2/official.json";
import latest from "../../data/latest.json";
import { i18n } from "../src/i18n";
import { marketOfficial, readOfficial, type OfficialFile } from "../src/utils/official";
import { officialText } from "../src/utils/officialText";
import { excludedFromRanking, rankableEurope } from "../src/utils/ranking";
import { evaluatePriceAlerts, type PriceAlertRule } from "../src/notifications/evaluateAlerts";
import { validFuelPayload } from "../src/utils/validateFuel";
import type { LatestEurope } from "../src/types/fuel";

const file = readOfficial(official)!;

test("official payload: valid file accepted, malformed payloads and caches rejected", () => {
  assert.ok(file);
  for (const broken of [null, "x", { ...official, schema: "v2" }, { ...official, markets: { AL: { ceilings: [{ prices: null }], rules: [] } } }]) {
    assert.equal(readOfficial(broken), null);
  }
  const http = structuredClone(official) as OfficialFile;
  http.markets.AL.ceilings[0].source_url = "http://example.org";
  assert.equal(readOfficial(http), null);
});

test("old Albanian decision is a dated record without a 50 L figure, in both languages", () => {
  const view = marketOfficial("AL", new Date("2026-12-11T09:00:00Z"), file)!;
  assert.equal(view.status, "unconfirmed");
  const en = officialText(view, i18n.en)!;
  assert.deepEqual(en.figures, [{ label: "Diesel", value: "211 ALL/L" }, { label: "Petrol", value: "195 ALL/L" }]);
  assert.equal(en.fill, null);
  assert.match(en.statusLine, /validity not confirmed/);
  assert.match(en.body, /not a guaranteed station price/);
  assert.match(en.body, /effective 10 Oct 2026 12:30/);
  const sq = officialText(view, i18n.sq)!;
  assert.equal(sq.figures[0].value, "211 lekë/L");
  assert.match(sq.statusLine, /pakonfirmuar/);
});

test("a freshly checked decision is current and gets the 50 L maximum", () => {
  const fresh = { ...file, markets: { ...file.markets, AL: { ...file.markets.AL, checked_on: "2026-10-12" } } };
  const view = marketOfficial("AL", new Date("2026-10-12T09:00:00Z"), fresh)!;
  assert.equal(view.status, "current");
  assert.equal(officialText(view, i18n.en)!.fill, "A 50 L fill at the ceiling costs at most 10,550 ALL (diesel), 9,750 ALL (petrol).");
});

test("Kosovo margin rule is text only; no file means no module", () => {
  const view = marketOfficial("XK", new Date("2026-12-11T09:00:00Z"), file)!;
  assert.equal(view.status, "unconfirmed");
  const en = officialText(view, i18n.en)!;
  assert.equal(en.figures.length, 0);
  assert.match(en.body, /€0\.12\/L above the average supply price/);
  assert.match(officialText(view, i18n.sq)!.body, /0,12 €\/L/);
  assert.equal(marketOfficial("XK", new Date(), null), null);
});

test("legacy reader still accepts the published latest.json; stale Kosovo is never ranked", () => {
  assert.equal(validFuelPayload(latest), true);
  const data = latest as LatestEurope;
  const ranked = rankableEurope(data.countries, "diesel");
  assert.ok(ranked.length >= 25);
  assert.ok(!ranked.some((r) => r.country === "Kosovo"));
  assert.ok(!ranked.some((r) => r.country === "Albania"));
  assert.deepEqual(excludedFromRanking(data.countries, "diesel"), { notices: ["Albania", "Kosovo"], unverified: [] });
});

test("no price alert fires from a stale reference, and official files are not alert input", () => {
  const data = latest as LatestEurope;
  const rule = (country: string, direction: "below" | "above", targetEur: number): PriceAlertRule => ({ id: country, country, fuelType: "diesel", direction, targetEur, createdAtUtc: "2026-12-01T00:00:00Z" });
  const now = new Date(`${data.as_of}T12:00:00Z`);
  const stale = { ...data, countries: data.countries.map((row) => row.country === "Kosovo" ? { ...row, source_as_of: "2026-11-01" } : row) };
  const kosovo = evaluatePriceAlerts(stale, [rule("Kosovo", "above", 0.01), rule("Kosovo", "below", 99)], now);
  assert.equal(kosovo.triggered.length, 0);
  const albania = evaluatePriceAlerts(data, [rule("Greece", "above", 0.01)], now);
  assert.equal(albania.triggered.length, 1, "a current reference still alerts");
  assert.equal(evaluatePriceAlerts(official as unknown as LatestEurope, [rule("Albania", "above", 0.01)], now).triggered.length, 0);
});
