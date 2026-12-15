import { test } from "node:test";
import assert from "node:assert/strict";
import latest from "../../data/latest.json";
import { deliverPriceAlerts, evaluatePriceAlerts, type PriceAlertRule } from "../src/notifications/evaluateAlerts";
import type { LatestEurope } from "../src/types/fuel";

const rule: PriceAlertRule = { id: "k", country: "Kosovo", fuelType: "diesel", direction: "below", targetEur: 2, createdAtUtc: "2026-12-13T10:00:00Z" };
const data: LatestEurope = {
  ...(latest as LatestEurope),
  countries: (latest as LatestEurope).countries.map(row => row.country === "Kosovo" ? {
    ...row, diesel_eur: 1.55, source_as_of: "2026-12-13", provenance: undefined,
    regional_notice: { tier: "authority-announcement", currency: "EUR", through: "2026-12-14", localStart: "10:00", prices: { diesel: 1.55 } },
  } : row),
};
const current = new Date("2026-12-14T22:59:59Z");

test("Kosovo alerts respect the local effective hour and the notice's inclusive date range", () => {
  assert.equal(evaluatePriceAlerts(data, [rule], new Date("2026-12-13T08:59:59Z")).triggered.length, 0);
  const hit = evaluatePriceAlerts(data, [rule], current);
  assert.equal(hit.triggered.length, 1);
  assert.equal(evaluatePriceAlerts(data, hit.next, current).triggered.length, 0);
  assert.equal(evaluatePriceAlerts(data, [rule], new Date("2026-12-14T23:00:00Z")).triggered.length, 0);
  const legacy = { ...data, countries: data.countries.map(row => row.country === "Kosovo" ? { ...row, regional_notice: undefined } : row) };
  assert.equal(evaluatePriceAlerts(legacy, [rule], current).triggered.length, 0);
});

test("a failed notification does not consume the price alert", async () => {
  const stored: PriceAlertRule[][] = [];
  const persist = async (rules: PriceAlertRule[]) => { stored.push(rules); };
  const failed = await deliverPriceAlerts(data, [rule], async () => false, persist, current);
  assert.deepEqual(failed.next, [rule]);
  assert.equal(stored.length, 0);
  const retry = await deliverPriceAlerts(data, failed.next, async () => true, persist, current);
  assert.equal(retry.triggered.length, 1);
  assert.equal(stored.length, 1);
  assert.ok(stored[0][0].lastTriggeredKey);
});
