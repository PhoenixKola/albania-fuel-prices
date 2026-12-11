import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { test } from "node:test";
import { validateStationAssets } from "../scripts/validateStationAssets";

test("production station assets require the pilot flag and matching fresh immutable tiles", () => {
  const temp = mkdtempSync(resolve(tmpdir(), "ks-station-assets-"));
  try {
    const enabled = { VITE_FR_STATION_PILOT: "true", VITE_DEPLOY_ENV: "production" };
    assert.equal(validateStationAssets(temp, {}), 0);
    assert.throws(() => validateStationAssets(temp, enabled), /manifest is missing/);
    const tile = "195_9";
    const bytes = JSON.stringify([{ id: "fr-prix-carburants:12", lat: 48.8566, lon: 2.3522, city: "Paris", address: "", prices: [] }]);
    const version = createHash("sha256").update(JSON.stringify([[tile, bytes]])).digest("hex");
    const root = resolve(temp, "station-data/fr");
    mkdirSync(resolve(root, version), { recursive: true });
    const file = resolve(root, version, tile + ".json");
    const manifest = { schema: "karburanti.station-retail.v1", country: "FR", currency: "EUR", unit: "litre", version, checkedAt: "2026-12-11T12:00:00.000Z", cells: [tile] };
    writeFileSync(resolve(root, "latest.json"), JSON.stringify(manifest));
    assert.throws(() => validateStationAssets(temp, { VITE_DEPLOY_ENV: "production" }), /pilot is off/);
    const now = Date.parse("2026-12-11T13:00:00Z");
    assert.throws(() => validateStationAssets(temp, enabled, now), /ENOENT/);
    writeFileSync(file, bytes);
    assert.equal(validateStationAssets(temp, enabled, now), 1);
    assert.throws(() => validateStationAssets(temp, enabled, now + 72 * 3600_000), /older than 72 hours/);
    writeFileSync(file, "[]");
    assert.throws(() => validateStationAssets(temp, enabled, now), /manifest version/);
  } finally {
    rmSync(temp, { recursive: true });
  }
});
