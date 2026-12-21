import { test } from "node:test";
import assert from "node:assert/strict";
import { buildRoad, journeyProgress, roadPathData, sampleRoad } from "../src/components/home/livingRoad/roadPath";
import { estimateJourney, formatJourneyCost } from "../src/components/home/livingRoad/journey";

const road = buildRoad([
  { x: 0, y: 100, w: 0.2 },
  { x: 50, y: 60, w: 0.1 },
  { x: 100, y: 0, w: 0.02 },
], 100, 100);

test("road sampling clamps, interpolates and stays on the authored ends", () => {
  assert.deepEqual([sampleRoad(road, 0).x, sampleRoad(road, 0).y], [0, 100]);
  const end = sampleRoad(road, 1);
  assert.ok(Math.abs(end.x - 100) < 1e-9 && Math.abs(end.y) < 1e-9);
  assert.deepEqual(sampleRoad(road, -3), sampleRoad(road, 0));
  assert.deepEqual(sampleRoad(road, 9), sampleRoad(road, 1));
  assert.deepEqual(sampleRoad(road, Number.NaN), sampleRoad(road, 0));
  const mid = sampleRoad(road, 0.5);
  assert.ok(mid.w < 0.2 && mid.w > 0.02, "perspective scale interpolates");
  assert.ok(Math.abs(Math.hypot(mid.dx, mid.dy) - 1) < 1e-9, "heading is a unit vector");
  assert.ok(mid.dy < 0, "heading points along the road toward the horizon");
});

test("progress is monotonic in travelled distance", () => {
  let previous = -1;
  for (let i = 0; i <= 50; i += 1) {
    const pose = sampleRoad(road, i / 50);
    assert.ok(pose.x >= previous - 1e-6);
    previous = pose.x;
  }
  assert.match(roadPathData(road), /^M0\.0 100\.0 L/);
});

test("journey progress is schematic, bounded and monotonic", () => {
  assert.equal(journeyProgress(0), 0);
  assert.equal(journeyProgress(-10), 0);
  assert.equal(journeyProgress(Number.NaN), 0);
  assert.equal(journeyProgress(1000), 1);
  assert.equal(journeyProgress(50000), 1);
  assert.ok(journeyProgress(50) < journeyProgress(100) && journeyProgress(100) < journeyProgress(500));
});

test("journey estimate uses litres = km × L/100km ÷ 100 and never invents a price", () => {
  assert.deepEqual(estimateJourney(250, 6, 2), { status: "ok", litres: 15, costEur: 30 });
  assert.deepEqual(estimateJourney(250, 6, null), { status: "noPrice", litres: 15, costEur: null });
  assert.deepEqual(estimateJourney(250, 6, 0), { status: "noPrice", litres: 15, costEur: null });
  assert.deepEqual(estimateJourney(250, 6, Number.NaN), { status: "noPrice", litres: 15, costEur: null });
  for (const [km, cons] of [[0, 6], [-1, 6], [10001, 6], [Number.NaN, 6], [250, 0], [250, 101], [250, Number.POSITIVE_INFINITY]]) {
    assert.equal(estimateJourney(km, cons, 2).status, "invalid", `${km} km, ${cons} L/100km`);
  }
});

test("journey cost follows the homepage money rules", () => {
  assert.equal(formatJourneyCost("Albania", 30, "eur", null, 100), "€30.00");
  assert.equal(formatJourneyCost("Albania", 30, "local", null, 98.5), "2,955 ALL");
  assert.equal(formatJourneyCost("Greece", 30, "local", { ALL: 98 }, 98), "€30.00");
  assert.match(formatJourneyCost("Hungary", 30, "local", { HUF: 400 }, 98), /12,?000/);
  assert.equal(formatJourneyCost("Hungary", 30, "local", null, 98), "€30.00");
  assert.equal(formatJourneyCost("Albania", null, "local", null, 98), "—");
});
