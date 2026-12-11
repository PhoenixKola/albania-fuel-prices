import assert from "node:assert/strict";
import { test } from "node:test";
import { evaluateStationAlert, parseStationAlerts, type StationAlert } from "../../shared/stationAlerts";
import { referenceShare, savingsShare, verifiedReference } from "../../shared/priceShare";
import { parseWidgetSelection, widgetSnapshot } from "../src/utils/widgetSnapshot";
import type { PricedStation } from "../../shared/stationPrices";
import type { LatestEurope } from "../src/types/fuel";

const now = Date.parse("2026-12-11T12:00:00Z");
const rule: StationAlert = { stationId: "fr-prix-carburants:7", grade: "E10", currency: "EUR", threshold: "1.750",
  direction: "below", paused: false, stationLat: 48.75, stationLon: 2.25 };
const station: PricedStation = { id: rule.stationId, address: "Fixture", city: "Paris", lat: 48.75, lon: 2.25,
  prices: [{ grade: "E10", eur: "1.750", observedAt: "2026-12-10T11:00:00Z" },
    { grade: "SP95", eur: "1.500", observedAt: "2026-12-10T11:00:00Z" }] };

test("station alerts require the same station and grade and deduplicate even corrected same-time readings", () => {
  const first = evaluateStationAlert(rule, station, now);
  assert.equal(first.reading?.grade, "E10");
  assert.equal(evaluateStationAlert(first.rule, station, now).reading, null);
  assert.equal(evaluateStationAlert(rule, { ...station, id: "node:7" }, now).reading, null);
  assert.equal(evaluateStationAlert(rule, { ...station, prices: station.prices.slice(1) }, now).reading, null);
  assert.equal(evaluateStationAlert({ ...rule, paused: true }, station, now).reading, null);
  assert.equal(evaluateStationAlert({ ...rule, direction: "above", threshold: "2" }, station, now).reading, null);
  assert.equal(evaluateStationAlert(rule, station, now + 4 * 86400000).reading, null);
  assert.equal(evaluateStationAlert(rule, station, now - 2 * 86400000).reading, null);
});

test("station storage is versioned and will not import national or legacy OSM rules", () => {
  assert.deepEqual(parseStationAlerts(JSON.stringify([rule])), []);
  assert.deepEqual(parseStationAlerts(JSON.stringify({ schema: 1, rules: [rule, rule, { ...rule, stationId: "node:7" }, { ...rule, currency: "ALL" }] })), [rule]);
  assert.deepEqual(parseStationAlerts("{"), []);
});

const snapshot: LatestEurope = {
  as_of: "2026-12-07", region: "Europe", unit: "EUR_per_liter", source: "Fixture source", source_url: "https://example.test",
  fetched_at_utc: "2026-12-07T12:00:00Z",
  countries: [
    { country: "Albania", gasoline95_eur: 1.9, diesel_eur: 2.119, lpg_eur: null },
    { country: "Kosovo", gasoline95_eur: 1.4, diesel_eur: 1.6, lpg_eur: null, provenance: "historical-fallback", last_observed_at: "2026-10-20" },
  ],
};

test("widget persists only a market/fuel selection and exposes dated reference or unavailable state", () => {
  assert.equal(parseWidgetSelection('{"country":"Albania","fuel":"E10"}'), null);
  const selection = parseWidgetSelection('{"country":"Albania","fuel":"diesel","lat":48.1}')!;
  assert.deepEqual(selection, { country: "Albania", fuel: "diesel" });
  const widget = widgetSnapshot(snapshot, selection, "sq", now);
  assert.match(widget.price, /2,119 EUR\/L/);
  assert.match(widget.meta, /2026-12-07/);
  assert.equal(widget.epoch, Date.parse("2026-12-07"));
  assert.equal(widgetSnapshot(snapshot, { ...selection, country: "Kosovo" }, "en", now).epoch, 0);
});

test("shares disclose source and older observations and drop noncanonical or location-bearing links", () => {
  const reading = verifiedReference(snapshot, "Albania", "diesel", now)!;
  assert.equal(reading.stale, true);
  const text = referenceShare(reading, "Albania", "Diesel", "en", "/stations?lat=48.2");
  assert.match(text, /2026-12-07 · Fixture source/);
  assert.match(text, /Older reading/);
  assert.doesNotMatch(text, /lat=/);
  assert.equal(verifiedReference(snapshot, "Kosovo", "diesel", now), null);
  const save = savingsShare({ grade: "E10", baselineEur: "2", candidateEur: "1.8",
    baselineDate: station.prices[0].observedAt, candidateDate: station.prices[0].observedAt,
    litres: 50, km: 100, consumption: 10, travel: 2, net: -10 }, "sq");
  assert.match(save, /-10,00 EUR/);
  assert.match(save, /https:\/\/karburantisot.com\/stations$/);
});
