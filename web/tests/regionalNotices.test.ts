import assert from "node:assert/strict";
import { test } from "node:test";
import { regionalAmount, regionalLabel, regionalNotices } from "../src/config/regionalNotices";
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
