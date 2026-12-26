import { test } from "node:test";
import assert from "node:assert/strict";
import official from "../../data/v2/official.json";
import latest from "../../data/latest.json";
import { i18n, resolveLang } from "../src/i18n";
import { marketOfficial, readOfficial } from "../src/utils/official";
import { excludedFromRanking, laneNotice } from "../src/utils/ranking";
import { countrySearchKey } from "../src/utils/countryName";
import { getCurrencyForCountry } from "../src/utils/currency";
import type { CountryPrices, LatestEurope } from "../src/types/fuel";

const data = latest as unknown as LatestEurope;
const row = (country: string) => data.countries.find((c) => c.country === country) as CountryPrices;
const at = (iso: string) => new Date(`${iso}T12:00:00Z`);

test("regional notices are labelled by their own state, never as unverified history", () => {
  assert.deepEqual(laneNotice(row("Albania"), at("2026-12-16")), { kind: "reported", date: "2026-12-15" });
  assert.deepEqual(laneNotice(row("Albania"), at("2026-12-21")), { kind: "expired", date: "2026-12-15" });
  const kosovoDate = row("Kosovo").source_as_of!;
  assert.deepEqual(laneNotice(row("Kosovo"), at(kosovoDate)), { kind: "announcement", date: kosovoDate });
  assert.equal(laneNotice(row("Germany")), null);
  const fallback = { ...row("Germany"), provenance: "historical-fallback" } as CountryPrices;
  assert.equal(laneNotice(fallback)?.kind, "unverified");
  assert.deepEqual(excludedFromRanking([fallback], "diesel"), { notices: [], unverified: ["Germany"] });
});

test("an official decision older than the current notice is not shown; the closed Albanian regime reads as expired", () => {
  const file = readOfficial(official)!;
  assert.equal(marketOfficial("AL", at("2026-12-21"), file, "2026-12-15"), null);
  assert.equal(marketOfficial("AL", at("2026-12-21"), file)?.status, "expired");
  assert.ok(marketOfficial("XK", at("2026-12-21"), file, "2026-12-20"));
});

test("country names follow the app language and search matches both languages without accents", () => {
  assert.equal(i18n.sq.countryName("Greece"), "Greqia");
  assert.equal(i18n.en.countryName("Greece"), "Greece");
  assert.ok(countrySearchKey("Albania").includes("shqiperia"));
  assert.ok(countrySearchKey("Germany").includes("gjermania"));
});

test("stored language wins; otherwise a supported default is chosen", () => {
  assert.equal(resolveLang("sq"), "sq");
  assert.equal(resolveLang("en"), "en");
  assert.ok(["en", "sq"].includes(resolveLang(null)));
  assert.ok(["en", "sq"].includes(resolveLang("fr")));
});

test("weekly trend spans read as weeks, short spans as days; Bulgaria prices in euro", () => {
  assert.equal(i18n.en.movement(91), "Movement · last 13 weeks");
  assert.equal(i18n.en.movement(7), "Movement · last 7 days");
  assert.equal(i18n.sq.trendChangeOver("€0.01", 28), "€0.01 në 4 javë");
  assert.equal(getCurrencyForCountry("Bulgaria"), "EUR");
});

test("both languages define the same keys", () => {
  assert.deepEqual(Object.keys(i18n.sq).sort(), Object.keys(i18n.en).sort());
});
