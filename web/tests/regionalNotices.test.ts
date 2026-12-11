import assert from "node:assert/strict";
import { test } from "node:test";
import { regionalAmount, regionalFuelForSlot, regionalHistory, regionalLabel, regionalNotices, regionalScope } from "../src/config/regionalNotices";
import { franceSnapshotAgeOk } from "../src/services/franceStationQuery";
import { WEB_REFERENCE } from "../src/config/webReference";

test("native reported ceilings stay separate from EU references and generate exact 50 L budgets", () => {
  const [al] = regionalNotices("AL");
  const [xk, previous] = regionalNotices("XK");
  assert.equal(regionalAmount(al.prices.diesel!, "ALL", "en", 50), "9,250 ALL");
  assert.equal(regionalAmount(xk.prices.diesel!, "EUR", "en", 50), "79.00 EUR");
  assert.equal(regionalLabel(xk, "en"), "Dated official announcement");
  assert.equal(previous.daily, true);
  for (const market of WEB_REFERENCE.countries.filter(row => ["Albania", "Kosovo"].includes(row.country))) {
    assert.equal(market.diesel_eur, null);
  }
});

test("France checks reject future or over-age snapshots without updating observation dates", () => {
  const check = "2026-12-11T12:00:00Z";
  const ms = Date.parse(check);
  assert.equal(franceSnapshotAgeOk(check, ms + 72 * 3600_000), true);
  assert.equal(franceSnapshotAgeOk(check, ms + 72 * 3600_000 + 1), false);
  assert.equal(franceSnapshotAgeOk(check, ms - 1), false);
});

test("regional dashboard selects the actual reported fuel and only comparable dated history", () => {
  const at = Date.parse("2026-12-11T19:00:00Z");
  const al = regionalNotices("AL", at);
  const xk = regionalNotices("XK", at);
  assert.equal(regionalFuelForSlot(al[0], "gasoline95"), "gasoline");
  assert.equal(regionalFuelForSlot(xk[0], "lpg"), "gas");
  assert.equal(regionalFuelForSlot(undefined, "diesel"), undefined);
  assert.deepEqual(regionalHistory(al, "diesel"), [{ date: "2026-12-11", value: 185 }]);
  assert.deepEqual(regionalHistory(xk, "diesel"), [{ date: "2026-12-09", value: 1.61 }, { date: "2026-12-11", value: 1.58 }]);
  assert.deepEqual(regionalHistory(xk, "lpg"), [{ date: "2026-12-09", value: 0.82 }, { date: "2026-12-11", value: 0.81 }]);
  assert.equal(regionalNotices("AL", Date.parse("2026-12-10T19:00:00Z")).some(row => row.date === "2026-12-11"), false);
  assert.match(regionalScope(al[0], "en"), /Official text not independently verified/);
  assert.match(regionalScope(xk[0], "en"), /For the stated date only/);
});
