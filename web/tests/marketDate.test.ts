import { test } from "node:test";
import assert from "node:assert/strict";
import type { LatestEurope } from "../src/models/fuel";
import { marketDate, describeMarketDate, marketSource } from "../src/models/marketDate";

const data: LatestEurope = {
  region: "Europe", unit: "EUR_per_liter", as_of: "2026-11-16",
  source: "cargopedia.net", source_url: "https://www.cargopedia.net/europe-fuel-prices", fetched_at_utc: "2026-11-18T15:00:00Z",
  countries: [
    { country: "Albania", gasoline95_eur: 1.828, diesel_eur: 2.327, lpg_eur: 0.787 },
    { country: "Kosovo", gasoline95_eur: 1.412, diesel_eur: 1.609, lpg_eur: null, last_observed_at: "2026-10-20", provenance: "historical-fallback" },
    { country: "Greece", gasoline95_eur: 1.974, diesel_eur: 2.043, lpg_eur: 1.241 },
    { country: "Italy", gasoline95_eur: 1.974, diesel_eur: 2.216, lpg_eur: 0.838, source_as_of: "2026-11-12" },
    { country: "Croatia", gasoline95_eur: 1.754, diesel_eur: 2.03, lpg_eur: 1.09, provenance: "date-unverified" },
  ],
};
const row = (name: string) => data.countries.find((item) => item.country === name);

test("each market gets its own date status; a fallback never inherits the feed date", () => {
  assert.deepEqual(marketDate(row("Albania"), data.as_of), { status: "verified", date: "2026-11-16" });
  assert.deepEqual(marketDate(row("Kosovo"), data.as_of), { status: "observed", date: "2026-10-20" });
  assert.deepEqual(marketDate(row("Italy"), data.as_of), { status: "verified", date: "2026-11-12" });
  assert.deepEqual(marketDate(row("Croatia"), data.as_of), { status: "unknown" });
  assert.deepEqual(marketDate(row("Albania"), undefined), { status: "unknown" });
});

test("labels distinguish observed, verified and unknown dates in EN and SQ", () => {
  const observed = describeMarketDate(marketDate(row("Kosovo"), data.as_of), "en");
  assert.equal(observed.unverified, true);
  assert.match(observed.value, /20 Oct 2026 · publication unverified/);
  assert.match(describeMarketDate(marketDate(row("Kosovo"), data.as_of), "sq").value, /publikimi i paverifikuar/);
  assert.equal(describeMarketDate({ status: "unknown" }, "sq").value, "E paverifikuar");
  assert.equal(describeMarketDate(marketDate(row("Albania"), data.as_of), "en").unverified, false);
});

test("an unverified market is not credited to the feed-wide source", () => {
  assert.equal(marketSource(row("Albania"), data, "en").name, "cargopedia.net");
  assert.equal(marketSource(row("Kosovo"), data, "en").url, null);
  assert.match(marketSource(row("Kosovo"), data, "en").name ?? "", /source unverified/);
});

test("a market with no licensed reference never inherits the feed date or source", () => {
  const unavailable = { country: "Albania", gasoline95_eur: null, diesel_eur: null, lpg_eur: null, provenance: "unavailable" as const };
  assert.deepEqual(marketDate(unavailable, data.as_of), { status: "unavailable" });
  assert.equal(describeMarketDate(marketDate(unavailable, data.as_of), "sq").value, "Pa referencë aktuale");
  assert.deepEqual(marketSource(unavailable, data, "en"), { name: "No licensed national reference for this market", url: null });
});

