import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveRegionalPrice, regionalAmount, regionalDateRange, regionalFuelForSlot, regionalHistory, regionalLabel, regionalNoticeExpired, regionalNotices, regionalScope } from "../src/config/regionalNotices";
import { franceSnapshotAgeOk } from "../src/services/franceStationQuery";
import { WEB_REFERENCE } from "../src/config/webReference";

test("native reported ceilings stay separate from EU references and generate exact 50 L budgets", () => {
  const asOf = Date.parse("2026-12-11T19:00:00Z");
  const [al] = regionalNotices("AL", asOf);
  const [xk, previous] = regionalNotices("XK", asOf);
  assert.equal(regionalAmount(al.prices.diesel!, "ALL", "en", 50), "9,250 ALL");
  assert.equal(regionalAmount(xk.prices.diesel!, "EUR", "en", 50), "79.00 EUR");
  assert.equal(regionalLabel(xk, "en"), "Dated official announcement");
  assert.equal(previous.daily, true);
  for (const market of WEB_REFERENCE.countries.filter(row => ["Albania", "Kosovo"].includes(row.country))) {
    assert.equal(market.diesel_eur, null);
  }
});

test("Kosovo range remains dated and expires at the end of its last local day", () => {
  const [notice] = regionalNotices("XK", Date.parse("2026-12-14T20:00:00Z"));
  assert.equal(regionalDateRange(notice, "en"), "13 Dec 2026 – 14 Dec 2026");
  assert.equal(regionalNoticeExpired(notice, Date.parse("2026-12-14T22:59:59Z")), false);
  assert.equal(regionalNoticeExpired(notice, Date.parse("2026-12-14T23:00:00Z")), true);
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

test("Albanian ceilings are historical after the government closed its board", () => {
  const before = Date.parse("2026-12-17T12:00:00Z");
  const after = Date.parse("2026-12-19T12:00:00Z");
  assert.ok(resolveRegionalPrice("Albania", "diesel", 100, before));
  const lastKnown = resolveRegionalPrice("Albania", "diesel", 100, after);
  assert.equal(lastKnown?.amount, 181);
  assert.equal(lastKnown?.lastKnown, true);
  assert.equal(resolveRegionalPrice("Albania", "diesel", 100, Date.parse("2027-04-01T12:00:00Z")), null);
  assert.equal(regionalNoticeExpired(regionalNotices("AL", after)[0], after), true);
});

test("Albania pump-price reports are labelled as such and age out after two weeks", () => {
  const pump = { market: "AL", date: "2026-12-21", tier: "reported-pump", daily: false, scope: "retail", currency: "ALL", unit: "L", reviewedOn: "2026-12-21",
    prices: { diesel: "176" }, sources: [{ publisher: "RTSH", url: "https://rtsh.al/a" }, { publisher: "ATA", url: "https://ata.gov.al/b" }] } as const;
  const row = { ...pump, prices: { ...pump.prices }, sources: [...pump.sources] };
  assert.equal(regionalLabel(row, "en"), "Reported pump price");
  assert.equal(regionalLabel(row, "sq"), "Çmim i raportuar në pompë");
  assert.match(regionalScope(row, "en"), /vary by station/);
  assert.equal(regionalNoticeExpired(row, Date.parse("2027-01-04T12:00:00Z")), false);
  assert.equal(regionalNoticeExpired(row, Date.parse("2027-01-05T12:00:00Z")), true);
});
