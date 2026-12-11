import { test } from "node:test";
import assert from "node:assert/strict";
import { getWeeklyDeltaEur } from "../src/models/trends";

test("weekly change uses calendar dates and rejects insufficient coverage", () => {
  const data = { unit: "EUR_per_liter" as const, generated_at_utc: "", dates: ["2026-11-02", "2026-11-06", "2026-11-09"], countries: { Albania: { diesel: [2.3, 2.4, 2.5], gasoline95: [], lpg: [] } } };
  assert.ok(Math.abs(getWeeklyDeltaEur(data, "Albania", "diesel")! - 0.2) < 1e-9);
  assert.equal(getWeeklyDeltaEur({ ...data, dates: ["2026-11-05", "2026-11-06", "2026-11-09"] }, "Albania", "diesel"), null);
});
