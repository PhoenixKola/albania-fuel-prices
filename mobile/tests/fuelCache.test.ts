import assert from "node:assert/strict";
import { test } from "node:test";
import latest from "../../data/latest.json";
import { acceptFuelRefresh, MAX_FUEL_BYTES, previousFuelPublication, readFuelCache } from "../src/utils/fuelCache";
import type { LatestEurope } from "../src/types/fuel";

const current = latest as LatestEurope;
const earlier = { ...current, as_of: "2026-11-30" };
const savedAtUtc = "2026-12-11T10:00:00.000Z";

test("installed app cache format still reads accepted legacy data", () => {
  assert.deepEqual(readFuelCache(JSON.stringify({ data: current, savedAtUtc }))?.data, current);
  assert.equal(readFuelCache(JSON.stringify({ data: current, savedAtUtc: "invalid" })), null);
  assert.equal(readFuelCache(" ".repeat(MAX_FUEL_BYTES + 1)), null);
  assert.equal(previousFuelPublication(current, current), null);
});

test("repeat refreshes preserve the previous comparable publication and reject regressions", () => {
  assert.equal(acceptFuelRefresh(current, current, earlier)?.previous, earlier);
  assert.equal(acceptFuelRefresh(current, earlier, null)?.previous, earlier);
  assert.equal(acceptFuelRefresh(earlier, current, null), null);
  assert.equal(acceptFuelRefresh({ ...current, source: "new-provider" }, current, earlier)?.previous, null);
});

test("an independently dated row survives an older or partial delivery within the same EU week", () => {
  const countries = (date: string) => current.countries.map(row => row.country === "Kosovo" ? { ...row, source_as_of: date } : row);
  const newer = { ...current, countries: countries("2026-12-15") };
  const older = { ...current, countries: countries("2026-12-11") };
  assert.equal(acceptFuelRefresh(older, newer, null)?.current.countries.find(row => row.country === "Kosovo")?.source_as_of, "2026-12-15");
  const missing = { ...current, countries: current.countries.filter(row => row.country !== "Kosovo") };
  assert.equal(acceptFuelRefresh(missing, newer, null)?.current.countries.find(row => row.country === "Kosovo")?.provenance, "historical-fallback");
});
