import { test } from "node:test";
import assert from "node:assert/strict";
import { buildRoad, geometricFraction, journeyProgress, sampleRoad } from "../src/utils/roadPath";
import { estimateJourney, formatTripCost, parseTripNumber, webTripUrl } from "../src/utils/journey";

test("journey estimate multiplies distance by consumption and never invents a price", () => {
  const ok = estimateJourney(250, 6.4, 1.6);
  assert.equal(ok.status, "ok");
  assert.ok(Math.abs((ok.litres ?? 0) - 16) < 1e-9);
  assert.ok(Math.abs((ok.costEur ?? 0) - 25.6) < 1e-9);

  const noPrice = estimateJourney(100, 7, null);
  assert.equal(noPrice.status, "noPrice");
  assert.equal(noPrice.costEur, null);
  assert.equal(noPrice.litres, 7);

  assert.equal(estimateJourney(0, 7, 1.5).status, "invalid");
  assert.equal(estimateJourney(10001, 7, 1.5).status, "invalid");
  assert.equal(estimateJourney(100, 101, 1.5).status, "invalid");
  assert.equal(estimateJourney(Number.NaN, 7, 1.5).status, "invalid");
  assert.equal(estimateJourney(100, 7, 0).status, "noPrice");
});

test("trip cost shows a dash without a total and whole units for high-rate currencies", () => {
  assert.equal(formatTripCost(null, "eur", "EUR", null), "—");
  assert.match(formatTripCost(25.6, "eur", "EUR", null), /25[.,]60/);
  const lek = formatTripCost(10, "local", "ALL", { ALL: 98.5 });
  assert.match(lek, /985/);
  assert.doesNotMatch(lek, /985[.,]\d/);
  assert.match(formatTripCost(10, "local", "XYZ", null), /10[.,]00/);
});

test("typed numbers accept a decimal comma and reject partial input", () => {
  assert.equal(parseTripNumber("6,5"), 6.5);
  assert.equal(parseTripNumber(" 120 "), 120);
  assert.equal(parseTripNumber("6."), null);
  assert.equal(parseTripNumber(""), null);
  assert.equal(parseTripNumber("-3"), null);
  assert.equal(parseTripNumber("1e3"), null);
});

test("web link carries the single-leg trip in the calculator's format", () => {
  const url = webTripUrl("North Macedonia", 120, 6.55, "diesel");
  assert.ok(url.startsWith("https://karburantisot.com/trip-cost-calculator?trip="));
  const trip = JSON.parse(decodeURIComponent(url.split("?trip=")[1]));
  assert.deepEqual(trip, {
    v: 1,
    legs: [{ country: "North Macedonia", km: "120" }],
    consumption: "6.6",
    fuel: "diesel",
    roundTrip: false,
  });
});

test("journey progress is monotonic, clamped and log-spaced", () => {
  assert.equal(journeyProgress(0), 0);
  assert.ok(Math.abs(journeyProgress(1000) - 1) < 1e-9);
  assert.equal(journeyProgress(5000), journeyProgress(1000));
  let prev = 0;
  for (const km of [5, 25, 50, 100, 300, 600, 1000]) {
    const p = journeyProgress(km);
    assert.ok(p > prev);
    prev = p;
  }
  assert.ok(journeyProgress(100) > 0.4 && journeyProgress(100) < 0.6);
});

test("road samples stay on the drawn path and narrow with distance", () => {
  const road = buildRoad(
    [
      { x: 800, y: 980, w: 0.15 },
      { x: 600, y: 760, w: 0.07 },
      { x: 200, y: 500, w: 0.01 },
    ],
    1536,
    1024,
  );
  const start = sampleRoad(road, 0);
  const end = sampleRoad(road, 1);
  assert.ok(Math.abs(start.x - 800) < 1 && Math.abs(start.y - 980) < 1);
  assert.ok(Math.abs(end.x - 200) < 1 && Math.abs(end.y - 500) < 1);
  assert.ok(sampleRoad(road, 0.5).w < start.w);
  assert.equal(geometricFraction(road, 0), 0);
  assert.ok(Math.abs(geometricFraction(road, 1) - 1) < 1e-9);
  assert.ok(geometricFraction(road, 0.5) > 0 && geometricFraction(road, 0.5) < 1);
});
