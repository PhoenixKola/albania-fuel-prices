import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveRegionalPrice } from "../src/config/regionalNotices";
import { calculateTrip, type TripInput } from "../src/utils/trip";

const now = Date.parse("2026-12-11T19:00:00Z");
const resolver: import("../src/utils/trip").TripRegionalResolver = (country, fuel, rate) => resolveRegionalPrice(country, fuel, rate, now);

test("regional calculator pricing resolves Albania and Kosovo from dated notices", () => {
  const al = resolver("Albania", "gasoline95", 100);
  const xk = resolver("Kosovo", "lpg", 100);
  assert.ok(al);
  assert.ok(xk);
  assert.equal(al?.fuel, "gasoline");
  assert.equal(al?.amount, 163);
  assert.equal(al?.eur, 1.63);
  assert.equal(xk?.fuel, "gas");
  assert.equal(xk?.amount, 0.81);
  assert.equal(xk?.eur, 0.81);
});

test("trip calculator stops asking manual prices when regional notice pricing exists", () => {
  const input: TripInput = {
    legs: [
      { country: "Albania", km: "100" },
      { country: "Kosovo", km: "100" },
    ],
    consumption: "7",
    fuel: "gasoline95",
    roundTrip: false,
  };
  const result = calculateTrip(input, [], 100, resolver);
  assert.equal(result.valid, true);
  assert.equal(result.complete, true);
  assert.equal(result.legs[0]?.needsPrice, false);
  assert.equal(result.legs[1]?.needsPrice, false);
  assert.equal(result.legs[0]?.userEntered, false);
  assert.equal(result.legs[1]?.userEntered, false);
  assert.equal(result.legs[0]?.cost?.toFixed(2), "11.41");
  assert.equal(result.legs[1]?.cost?.toFixed(2), "9.38");
});


test("injected regional data never leaks into isolated trip calculations", () => {
  const input: TripInput = { legs: [{ country: "Albania", km: "100" }], consumption: "7", fuel: "diesel", roundTrip: false };
  assert.equal(calculateTrip(input, [], 100).totalEur, null);
  const regional = calculateTrip(input, [], 100, resolver);
  assert.equal(regional.totalEur?.toFixed(2), "12.95");
  assert.equal(regional.legs[0].regional?.notice.date, "2026-12-11");
  assert.equal(regional.legs[0].regional?.fuel, "diesel");
  assert.equal(calculateTrip(input, [], null, resolver).complete, false);
});

test("regional budgets respect local start times and label expired daily ceilings as last known", () => {
  const at = (time: string) => resolveRegionalPrice("Kosovo", "diesel", null, Date.parse(time));
  assert.equal(at("2026-12-15T08:59:59Z")?.lastKnown, true);
  assert.equal(at("2026-12-15T09:00:00Z")?.amount, 1.55);
  assert.equal(at("2026-12-15T09:00:00Z")?.lastKnown, false);
  assert.equal(at("2026-12-15T22:59:59Z")?.amount, 1.55);
  assert.equal(at("2026-12-15T23:00:00Z")?.lastKnown, true);
  assert.equal(at("2027-01-15T12:00:00Z"), null);
});
