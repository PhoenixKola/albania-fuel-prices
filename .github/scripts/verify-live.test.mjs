import { test } from "node:test";
import assert from "node:assert/strict";
import { assessEu, assessFrance, assessLive, assessRegional, parseLiveMarkers } from "./verify-live.mjs";

const now = new Date("2026-10-23T12:00:00Z");
const sha = "a".repeat(40);
const live = { asOf: "2026-10-19", buildDate: "2026-10-21", buildSha: sha };

test("four-day-old publication is healthy when repo and deployed build agree", () => {
  assert.deepEqual(assessLive({ live, repoAsOf: "2026-10-19", now }), { status: "HEALTHY", ageDays: 4, legacy: false });
});

test("older deployed publication and missing web/data commit are deployment failures", () => {
  assert.throws(() => assessLive({ live, repoAsOf: "2026-10-20", now }), /Deployment lag: live publication/);
  assert.throws(() => assessLive({ live, repoAsOf: "2026-10-19", relevantChanges: true, now }), /Deployment lag: web\/data/);
  assert.equal(assessLive({ live, repoAsOf: "2026-10-19", relevantChanges: false, now }).status, "HEALTHY");
});

test("legacy marker is temporarily compatible only when its date covers relevant changes", () => {
  assert.equal(assessLive({ live: { ...live, buildSha: null }, repoAsOf: "2026-10-19", legacyCovered: true, now }).status, "HEALTHY");
  assert.throws(() => assessLive({ live: { ...live, buildSha: null }, repoAsOf: "2026-10-19", now }), /lacks build-sha/);
});

test("missing, future and invalid markers fail while a newer live snapshot is treated as a race", () => {
  assert.deepEqual(parseLiveMarkers('<meta name="data-as-of" content="2026-10-19" /><meta name="build-date" content="2026-10-21" /><meta name="build-sha" content="abc" />'), { asOf: "2026-10-19", euAsOf: null, buildDate: "2026-10-21", buildSha: "abc" });
  assert.throws(() => assessLive({ live: { ...live, asOf: null }, repoAsOf: "2026-10-19", now }), /data-as-of/);
  assert.throws(() => assessLive({ live: { ...live, buildDate: "2026-10-24" }, repoAsOf: "2026-10-19", now }), /Impossible build-date/);
  assert.throws(() => assessLive({ live: { ...live, buildSha: "bad" }, repoAsOf: "2026-10-19", now }), /Invalid build-sha/);
  assert.equal(assessLive({ live: { ...live, asOf: "2026-10-20" }, repoAsOf: "2026-10-19", now }).status, "RACE");
});

test("EU marker must be present and not behind the repository week", () => {
  assert.equal(assessEu("2026-12-07", "2026-12-07"), "2026-12-07");
  assert.throws(() => assessEu(null, "2026-12-07"), /eu-reference-as-of/);
  assert.throws(() => assessEu("2026-11-30", "2026-12-07"), /Deployment lag: live EU/);
});

test("France live check validates pointer, status, tiles and cache headers", () => {
  const version = "a".repeat(64);
  const pointer = { isJson: true, cacheControl: "public, max-age=300, must-revalidate", json: { schema: "karburanti.station-retail.v1", version, checkedAt: "2026-12-11T06:00:00.000Z", cells: ["195_9"] } };
  const status = { isJson: true, json: { version, checkedAt: "2026-12-11T06:00:00.000Z", state: "fresh", latestObservedAt: "2026-12-11T05:00:00Z" } };
  const tiles = [{ key: "195_9", isJson: true, cacheControl: "public, max-age=31536000, immutable", json: [{ id: "fr-prix-carburants:1" }] }];
  const at = new Date("2026-12-11T08:00:00Z");
  assert.equal(assessFrance({ pointer, status, tiles }, at).warnings.length, 0);
  assert.equal(assessFrance({ pointer, status, tiles }, new Date("2026-12-11T20:00:00Z")).warnings.length, 1);
  assert.throws(() => assessFrance({ pointer: { isJson: false, json: null }, status, tiles }, at), /SPA fallback/);
  assert.throws(() => assessFrance({ pointer, status: { isJson: true, json: { ...status.json, version: "b".repeat(64) } }, tiles }, at), /status\.json/);
  assert.throws(() => assessFrance({ pointer, status, tiles: [{ ...tiles[0], json: "<html>" }] }, at), /tile 195_9/);
  assert.throws(() => assessFrance({ pointer, status, tiles: [{ ...tiles[0], cacheControl: "max-age=300" }] }, at), /immutable/);
  assert.throws(() => assessFrance({ pointer, status, tiles }, new Date("2026-12-14T08:00:00Z")), /72-hour gate/);
});

test("regional deployment must publish both accepted dated notices", () => {
  const at = new Date("2026-12-11T19:00:00Z");
  const regional = { notices: [{ market: "AL", date: "2026-12-11", prices: { diesel: "185" } }, { market: "XK", date: "2026-12-11", prices: { diesel: "1.58" } }] };
  const official = { markets: {} };
  const al = '<section data-regional-market="AL" data-regional-date="2026-12-11" data-regional-prices="1">';
  const xk = al.replace('"AL"', '"XK"');
  assert.equal(assessRegional(al + xk, regional, official, at).length, 2);
  assert.throws(() => assessRegional(al, regional, official, at), /Missing regional availability marker for XK/);
  assert.throws(() => assessRegional(al + xk.replace('prices="1"', 'prices="0"'), regional, official, at), /Regional deployment mismatch for XK/);
  assert.throws(() => assessRegional(al.replace('2026-12-11', '2026-12-09') + xk, regional, official, at), /Regional deployment mismatch for AL/);
  const newer = { ...regional, alLead: { date: "2026-12-15", url: "https://ata.gov.al/notice" } };
  const after = new Date("2026-12-15T19:00:00Z");
  assert.throws(() => assessRegional(al + xk, newer, official, after), /Missing published review status for AL/);
  assert.match(assessRegional(al.replace(">", ' data-regional-pending="2026-12-15">') + xk, newer, official, after)[0], /^::warning::AL: notice 2026-12-15 is awaiting review/);
});
