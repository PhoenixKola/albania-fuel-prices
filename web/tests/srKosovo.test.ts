import assert from "node:assert/strict";
import test from "node:test";
import { languageAlternates, pageLocale } from "../src/config/localizedPaths";
import { regionalNotices } from "../src/config/regionalNotices";
import { SR_KOSOVO_PATH, srAmount, srDate, srKosovoAnswer, srShortDate } from "../src/config/srKosovo";

test("Serbian Kosovo page is a reciprocal alternate of the English and Albanian pages", () => {
  const alternates = languageAlternates(SR_KOSOVO_PATH);
  assert.deepEqual(alternates.map(item => item.lang), ["en", "sq", "sr", "x-default"]);
  for (const { path } of alternates) assert.deepEqual(languageAlternates(path), alternates);
  assert.equal(pageLocale(SR_KOSOVO_PATH), "sr");
  assert.equal(pageLocale("/fuel-prices/kosovo"), undefined);
});

test("Serbian answer states the notice date and flags a lapsed notice", () => {
  const row = regionalNotices("XK")[0];
  const day = Date.parse(`${row.through ?? row.date}T11:00:00Z`);
  const later = day + 5 * 86_400_000;
  assert.ok(srKosovoAnswer(day).includes(srDate(row)));
  if (row.prices.diesel) assert.ok(srKosovoAnswer(day).includes(srAmount(row.prices.diesel)));
  assert.doesNotMatch(srKosovoAnswer(day), /važi samo/);
  if (row.daily) assert.match(srKosovoAnswer(later), /važi samo za navedeni datum/);
  assert.equal(srDate({ date: "2026-12-27", through: "2026-12-28" }), "27. decembar 2026. – 28. decembar 2026.");
  assert.equal(srShortDate({ date: "2026-12-05" }), "5.12.2026.");
});
