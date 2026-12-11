import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveRegionalPrice } from "../src/config/regionalNotices";
import { calculateTrip, type TripInput } from "../src/utils/trip";

test("regional calculator pricing resolves Albania and Kosovo from dated notices", () => {
  const al = resolveRegionalPrice("Albania", "gasoline95", 100);
  const xk = resolveRegionalPrice("Kosovo", "lpg", 100);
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
  const result = calculateTrip(input, [], 100);
  assert.equal(result.valid, true);
  assert.equal(result.complete, true);
  assert.equal(result.legs[0]?.needsPrice, false);
  assert.equal(result.legs[1]?.needsPrice, false);
  assert.equal(result.legs[0]?.userEntered, false);
  assert.equal(result.legs[1]?.userEntered, false);
  assert.equal(result.legs[0]?.cost?.toFixed(2), "11.41");
  assert.equal(result.legs[1]?.cost?.toFixed(2), "9.38");
});
