import assert from "node:assert/strict";
import { test } from "node:test";
import { fuelEmbedHtml, embedCsp } from "../scripts/fuelEmbeds";
import { embedPath, embedSnippet, parseEmbedPath, regionalFuelReport } from "../src/config/regionalFuel";

const file = {
  schema: "karburanti.eu-weekly.v1", category: "national-reference", source_id: "eu-weekly-oil-bulletin",
  weeks: [
    { as_of: "2026-12-07", countries: { GR: { diesel: 1.909, gasoline95: 1.881 } } },
    { as_of: "2026-11-30", countries: { GR: { diesel: 1.905 } } },
    { as_of: "2026-12-14", countries: { GR: { diesel: 9 } } },
  ],
};
const now = new Date("2026-12-11T11:00:00Z");
const choice = { market: "GR", fuel: "diesel", lang: "sq", theme: "light" } as const;

test("a regional change requires a matched market, fuel and exact prior bulletin Monday", () => {
  const result = regionalFuelReport(file, now);
  assert.equal(result.asOf, "2026-12-07");
  assert.equal(result.previous, "2026-11-30");
  assert.deepEqual(result.rows[0], { market: "GR", fuel: "diesel", eurMilliPerL: 1909, tankEuroCents: 9545, weekDeltaMilli: 4 });
  assert.equal(result.rows[1].weekDeltaMilli, null);
  assert.equal(result.rows[2].eurMilliPerL, null);
  const gap = { ...file, weeks: [file.weeks[0], { ...file.weeks[1], as_of: "2026-11-23" }] };
  assert.equal(regionalFuelReport(gap, now).rows[0].weekDeltaMilli, null);
  assert.equal(regionalFuelReport({ ...file, category: "retail-ceiling" }, now).asOf, null);
  assert.equal(regionalFuelReport({ ...file, source_id: "different" }, now).asOf, null);
});

test("an embed has fixed bounded choices, source attribution and no executable dependency", () => {
  const path = embedPath(choice);
  assert.deepEqual(parseEmbedPath(path), choice);
  for (const candidate of [`${path}?src=https://other.test`, `${path}/`, "/embed/fuel-al-lpg-sr-white", "/embed/%2e%2e"]) {
    assert.equal(fuelEmbedHtml(candidate, regionalFuelReport(file, now)), null);
  }
  const html = fuelEmbedHtml(path, regionalFuelReport(file, now))!;
  assert.match(html, /<html lang="sq" data-theme="light">/);
  assert.match(html, /1,909/);
  assert.match(html, /CC BY 4\.0/);
  assert.doesNotMatch(html, /<script|<iframe|<img|<link/i);
  assert.match(embedCsp, /default-src 'none'.*frame-ancestors https:/);
  assert.match(embedSnippet(choice), /loading="lazy".*referrerpolicy="no-referrer".*sandbox="allow-popups allow-popups-to-escape-sandbox"/);
  assert.match(embedSnippet(choice), /<p><a href="https:\/\/karburantisot\.com\/market-report#eu-weekly"/);
  const delayed = regionalFuelReport(file, new Date("2026-12-18T10:00:00Z"));
  const delayedHtml = fuelEmbedHtml(path, delayed)!;
  assert.match(delayedHtml, /2026-12-14/); // a valid week date, even when the selected value is missing
  assert.doesNotMatch(delayedHtml, /class="price"/);
  const stale = regionalFuelReport({ ...file, weeks: file.weeks.slice(0, 2) }, new Date("2026-12-17T00:00:00Z"));
  assert.equal(stale.delayed, true);
  assert.doesNotMatch(fuelEmbedHtml(path, stale)!, /class="price"/);
});
