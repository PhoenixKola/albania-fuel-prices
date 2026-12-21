import assert from "node:assert/strict";
import { test } from "node:test";
import { calculatorNotice } from "../src/config/regionalNotices";
import { fxCacheIsFresh, parseFxCache } from "../src/hooks/useFxRates";
import { holidayBulletinNote } from "../src/models/webReference";
import { getCurrencyForCountry } from "../src/utils/currency";
import { formatCurrency, formatDate } from "../src/utils/localeFormat";

test("calculators keep the last Kosovo notice overnight and drop it after three days", () => {
  const at = (time: string) => calculatorNotice("XK", Date.parse(time));
  const tomorrowMorning = at("2026-12-22T07:00:00Z");
  assert.ok(tomorrowMorning);
  assert.equal(at("2027-01-20T07:00:00Z"), null);
});

test("Albania stays available as a labelled last known price after the board closed", () => {
  assert.equal(calculatorNotice("AL", Date.parse("2026-12-21T12:00:00Z"))?.lastKnown, true);
  assert.equal(calculatorNotice("AL", Date.parse("2027-06-01T12:00:00Z")), null);
});

test("exchange-rate cache survives reloads, rejects damage and expires after a day", () => {
  const now = Date.parse("2026-12-21T12:00:00Z");
  const cache = parseFxCache(JSON.stringify({ fetchedAtUtc: "2026-12-21T02:00:00Z", date: "2026-12-21", rates: { usd: 1.1, all: 89.5, bad: "x" } }));
  assert.deepEqual(cache?.rates, { USD: 1.1, ALL: 89.5 });
  assert.equal(fxCacheIsFresh(cache, now), true);
  assert.equal(fxCacheIsFresh(cache, now + 86_400_000), false);
  assert.equal(fxCacheIsFresh(cache, Date.parse("2026-12-20T00:00:00Z")), false);
  for (const raw of ["", "null", "{}", "[object Object]"]) assert.equal(parseFxCache(raw), null);
});

test("euro members use the euro and lek amounts never show cents", () => {
  assert.equal(getCurrencyForCountry("Bulgaria"), "EUR");
  assert.equal(getCurrencyForCountry("Croatia"), "EUR");
  assert.equal(formatCurrency(1267.4, "ALL", "en"), "1,267\u00a0ALL");
  assert.equal(formatCurrency(1267.4, "ALL", "sq"), "1\u00a0267\u00a0lekë");
  assert.equal(formatDate("2026-12-14", "sq"), "14 dhj 2026");
});

test("the holiday bulletin note appears only around Christmas and New Year", () => {
  assert.equal(holidayBulletinNote("en", new Date("2026-12-10T00:00:00Z")), "");
  assert.match(holidayBulletinNote("en", new Date("2026-12-28T00:00:00Z")), /skip a week/);
  assert.match(holidayBulletinNote("sq", new Date("2027-01-04T00:00:00Z")), /Komisioni/);
  assert.equal(holidayBulletinNote("en", new Date("2027-01-20T00:00:00Z")), "");
});
