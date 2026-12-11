import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { test } from "node:test";
import { validateStationAssets } from "../scripts/validateStationAssets";
import { prepareStationSnapshot, readStatus } from "../scripts/stationSnapshot";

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
    assert.throws(() => validateStationAssets(temp, enabled, now), /latest\.json version/);
  } finally {
    rmSync(temp, { recursive: true });
  }
});

function writeSnapshot(root: string, checkedAt: string, price: string) {
  const tile = "195_9";
  const bytes = JSON.stringify([{ id: "fr-prix-carburants:12", lat: 48.8566, lon: 2.3522, city: "Paris", address: "1 rue", prices: [{ grade: "Gazole", eur: price, observedAt: "2026-12-11T10:00:00Z" }] }]);
  const version = createHash("sha256").update(JSON.stringify([[tile, bytes]])).digest("hex");
  mkdirSync(resolve(root, version), { recursive: true });
  writeFileSync(resolve(root, version, `${tile}.json`), bytes);
  writeFileSync(resolve(root, "latest.json"), JSON.stringify({ schema: "karburanti.station-retail.v1", country: "FR", currency: "EUR", unit: "litre", version, checkedAt, cells: [tile] }));
  return version;
}

test("France snapshot lifecycle: first run, retention, failed refresh, corrupt artifact, expiry and disable switch", () => {
  const temp = mkdtempSync(resolve(tmpdir(), "ks-station-prepare-"));
  const enabled = { VITE_FR_STATION_PILOT: "true", VITE_DEPLOY_ENV: "production" };
  try {
    const now = Date.parse("2026-12-11T13:00:00Z");
    const dist = resolve(temp, "dist");
    const out = resolve(dist, "station-data/fr");
    const base = { out, now, disabled: false };

    // First deploy: no artifact, failed fetch → feature stays off, nothing published.
    let run = prepareStationSnapshot({ ...base, restored: null, staged: null, attempted: true, fetchError: new Error("HTTP 503") });
    assert.equal(run.pilot, false); assert.equal(run.status.state, "unavailable"); assert.equal(existsSync(out), false);
    assert.equal(validateStationAssets(dist, { VITE_DEPLOY_ENV: "production" }), 0);

    // First successful fetch.
    const staged1 = resolve(temp, "staged1");
    const v1 = writeSnapshot(staged1, "2026-12-11T12:30:00.000Z", "1.700");
    run = prepareStationSnapshot({ ...base, restored: null, staged: staged1, attempted: true, fetchError: null });
    assert.equal(run.pilot, true); assert.equal(run.status.state, "fresh"); assert.equal(run.status.latestObservedAt, "2026-12-11T10:00:00Z");
    assert.equal(validateStationAssets(dist, enabled, now), 1);
    const artifact1 = resolve(temp, "artifact1");
    cpSync(out, artifact1, { recursive: true });

    // Next refresh with new content keeps the previous version alongside the new pointer.
    const staged2 = resolve(temp, "staged2");
    const v2 = writeSnapshot(staged2, "2026-12-11T12:50:00.000Z", "1.650");
    run = prepareStationSnapshot({ ...base, restored: artifact1, staged: staged2, attempted: true, fetchError: null });
    assert.equal(run.status.version, v2); assert.equal(run.status.previousVersion, v1);
    assert.equal(validateStationAssets(dist, enabled, now), 2);
    const artifact2 = resolve(temp, "artifact2");
    cpSync(out, artifact2, { recursive: true });

    // Source failure: last good snapshot and its original check time are kept; status says degraded.
    run = prepareStationSnapshot({ ...base, restored: artifact2, staged: null, attempted: true, fetchError: new Error("timeout") });
    assert.equal(run.status.state, "degraded"); assert.equal(run.status.checkedAt, "2026-12-11T12:50:00.000Z");
    assert.equal(run.status.lastAttemptOk, false); assert.equal(run.status.lastError, "timeout");
    assert.equal(readStatus(out)?.previousVersion, v1);

    // Code-only deploy reuses the snapshot without fetching and keeps the last attempt record.
    run = prepareStationSnapshot({ ...base, restored: artifact2, staged: null, attempted: false, fetchError: null });
    assert.equal(run.status.state, "reused"); assert.equal(run.status.lastAttemptOk, true);

    // A tampered artifact is rejected rather than published.
    const tampered = resolve(temp, "tampered");
    cpSync(artifact2, tampered, { recursive: true });
    writeFileSync(resolve(tampered, v2, "195_9.json"), "[]");
    run = prepareStationSnapshot({ ...base, restored: tampered, staged: null, attempted: true, fetchError: new Error("offline") });
    assert.equal(run.status.version, null); assert.equal(run.pilot, false);
    assert.match(run.log.join("\n"), /do not match/);

    // Snapshots older than 72 hours are not served.
    run = prepareStationSnapshot({ ...base, now: now + 73 * 3_600_000, restored: artifact2, staged: null, attempted: true, fetchError: new Error("offline") });
    assert.equal(run.status.state, "unavailable"); assert.equal(existsSync(out), false);

    // Rollback switch publishes nothing even with valid data.
    run = prepareStationSnapshot({ ...base, disabled: true, restored: artifact2, staged: null, attempted: false, fetchError: null });
    assert.equal(run.pilot, false); assert.equal(run.status.state, "disabled"); assert.equal(existsSync(out), false);

    // Unreferenced files are refused by the build validator.
    prepareStationSnapshot({ ...base, restored: artifact2, staged: null, attempted: false, fetchError: null });
    writeFileSync(resolve(out, "stray.json"), "{}");
    assert.throws(() => validateStationAssets(dist, enabled, now), /Unexpected France station entry/);
    assert.equal(JSON.parse(readFileSync(resolve(artifact2, "status.json"), "utf8")).state, "fresh");
  } finally {
    rmSync(temp, { recursive: true });
  }
});
