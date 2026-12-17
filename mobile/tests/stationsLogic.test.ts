import assert from "node:assert/strict";
import { test } from "node:test";
import fixture from "./fixtures/v5-elements.json";
import { searchAlbaniaPlaces } from "../src/data/placeSearch";
import { acquireLocation, permissionStep } from "../src/utils/locationAcquisition";
import { shouldLocateOnFocus, validPosition } from "../src/utils/locationPolicy";
import { readStationCache } from "../src/utils/stationCache";
import { albaniaArea, inAlbaniaSnapshotArea, nominatimToElements, requestStations } from "../src/utils/stationRequest";
import { parseStationSnapshot, readHours, stationTimeZone } from "../src/utils/stationSnapshot";

const position = (lat: number, lon: number, timestamp = Date.now(), accuracy = 30) => ({ timestamp, coords: { latitude: lat, longitude: lon, accuracy } });
const center = { lat: 42.0683, lon: 19.5126 };

test("permission states map to locate, explanation, or Settings", () => {
  assert.equal(permissionStep("granted", true), "locate");
  assert.equal(permissionStep("unknown", true), "prompt");
  assert.equal(permissionStep("denied", true), "prompt");
  assert.equal(permissionStep("denied", false), "settings");
});

test("foreground and tab focus do not loop GPS or replace a chosen place", () => {
  assert.equal(shouldLocateOnFocus(false, "granted", "device", false, 0), false);
  assert.equal(shouldLocateOnFocus(true, "granted", "device", false, 0), true);
  assert.equal(shouldLocateOnFocus(true, "granted", "device", true, 290_000, 300_000, 290_000), false);
  assert.equal(shouldLocateOnFocus(true, "granted", "device", true, 1_000, 300_000, 1_000), true);
  assert.equal(shouldLocateOnFocus(true, "granted", "city", true, 0), false);
  assert.equal(shouldLocateOnFocus(true, "granted", "lastKnown", true, 10_000, 70_001), true);
  assert.equal(shouldLocateOnFocus(true, "denied", "device", false, 0), false);
});

test("recent fix enforces age and accuracy; a fresh fix is not mislabelled", () => {
  const now = Date.now();
  assert.deepEqual(validPosition(position(42.2, 19.4, now - 1000, 40), true, now), { lat: 42.2, lon: 19.4 });
  assert.equal(validPosition(position(42.2, 19.4, now - 11 * 60_000), true, now), null);
  assert.equal(validPosition(position(42.2, 19.4, now, 3000), true, now), null);
  assert.equal(validPosition(position(999, 19.4), false, now), null);
});

test("services off and cold GPS timeout finish with actionable outcomes", async () => {
  const off = await acquireLocation({ servicesEnabled: async () => false, recent: async () => null, fresh: async () => null }, () => false, () => true);
  assert.equal(off.issue, "servicesOff");
  const cold = await acquireLocation({ servicesEnabled: async () => true, recent: async () => null, fresh: () => new Promise(() => {}) }, () => false, () => true, { services: 10, recent: 10, fresh: 15 });
  assert.equal(cold.issue, "noFix");
});

test("a fast Berlin fix wins over a pending last-known location", async () => {
  const seen: string[] = [];
  let release!: (p: ReturnType<typeof position>) => void;
  const pending = new Promise<ReturnType<typeof position>>(resolve => { release = resolve; });
  const result = await acquireLocation({
    servicesEnabled: async () => true,
    recent: () => pending,
    fresh: async () => position(52.52, 13.405),
  }, (coords, source) => {
    seen.push(source);
    assert.equal(coords.lat, 52.52);
    release(position(41.3, 19.8));
    return true;
  }, () => true);
  assert.equal(result.issue, null);
  assert.deepEqual(seen, ["device"]);
});

test("recent fix is offered before fresh GPS completes, then upgraded", async () => {
  let finishFresh!: (value: ReturnType<typeof position>) => void;
  const seen: string[] = [];
  const run = acquireLocation({ servicesEnabled: async () => true, recent: async () => position(42.2, 19.4), fresh: () => new Promise((resolve) => { finishFresh = resolve; }) },
    (_, source) => { seen.push(source); return true; }, () => true);
  await new Promise((resolve) => setTimeout(resolve, 5));
  assert.deepEqual(seen, ["lastKnown"]);
  finishFresh(position(42.201, 19.401));
  assert.equal((await run).issue, null);
  assert.deepEqual(seen, ["lastKnown", "device"]);
});

test("a manual place selection supersedes pending GPS without overwriting it", async () => {
  let current = true;
  let finishFresh!: (value: ReturnType<typeof position>) => void;
  const seen: string[] = [];
  const run = acquireLocation({ servicesEnabled: async () => true, recent: async () => null, fresh: () => new Promise((resolve) => { finishFresh = resolve; }) },
    (_, source) => { seen.push(source); return true; }, () => current);
  await new Promise((resolve) => setTimeout(resolve, 5));
  current = false;
  finishFresh(position(42.2, 19.4));
  assert.equal((await run).cancelled, true);
  assert.deepEqual(seen, []);
});

test("offline place search includes non-presets and ignores Albanian accents", () => {
  for (const name of ["Koplik", "Lezhe", "Puke"]) assert.ok(searchAlbaniaPlaces(name).length > 0, name);
  assert.equal(searchAlbaniaPlaces("x").length, 0);
  assert.ok(searchAlbaniaPlaces("Tirana").length > 0);
});

test("v5 node and way elements parse, sort by real distance, and permit empty results", () => {
  const stations = parseStationSnapshot(fixture, center);
  assert.equal(stations.length, 3);
  assert.equal(stations[0].id.startsWith("way:"), true);
  assert.equal(stations[2].id, "node:4548140893");
  assert.equal(stations[1].isOpen24Hours, true);
  assert.deepEqual(parseStationSnapshot({ elements: [] }, center), []);
  assert.throws(() => parseStationSnapshot({ message: "bad" }, center), /invalid-response/);
});

test("stations respect the selected radius, unique IDs and their own timezone", () => {
  const berlin = { lat: 52.52, lon: 13.405 };
  const station = { type: "node", id: 1, ...berlin, tags: { opening_hours: "07:00-19:00" } };
  const at = new Date("2026-12-15T18:15:00Z");
  const result = parseStationSnapshot({ elements: [station, station, { ...station, id: 2, lat: berlin.lat + 1 }] }, berlin, at, 5000);
  assert.equal(result.length, 1);
  assert.equal(stationTimeZone(berlin), "Europe/Berlin");
  assert.equal(result[0].isOpenNow, false);
  assert.equal(readHours("07:00-19:00", at, "America/New_York").isOpenNow, true);
  assert.equal(readHours("07:00-19:00", at, result[0].timeZone).hoursChangeLocal, "07:00");
});

test("a global provider timeout envelope tries the next provider", async () => {
  const urls: string[] = [];
  const fetcher: typeof fetch = async input => {
    urls.push(String(input));
    return new Response(JSON.stringify(urls.length === 1 ? { elements: [], remark: "runtime error: Query timed out" } : []));
  };
  await requestStations({ lat: 52.52, lon: 13.405 }, 5000, new AbortController().signal, fetcher);
  assert.match(urls[1], /nominatim\.openstreetmap\.org/);
});

test("Albania snapshot and international GPS use appropriate endpoints", async () => {
  const urls: string[] = [];
  const fetcher = (async (url: string) => { urls.push(url); return { ok: true, json: async () => fixture } as Response; }) as typeof fetch;
  const signal = new AbortController().signal;
  assert.equal(inAlbaniaSnapshotArea(center), true);
  assert.equal(inAlbaniaSnapshotArea({ lat: 42.21361, lon: 19.43639 }), true); // Koplik
  assert.equal(inAlbaniaSnapshotArea({ lat: 42.44, lon: 19.26 }), false); // Podgorica
  assert.equal((await requestStations(center, 5000, signal, fetcher)).source, "snapshot");
  assert.ok(urls[0].startsWith("https://fuel-proxy.fenixkola.workers.dev?"));
  assert.equal((await requestStations({ lat: 52.52, lon: 13.405 }, 2000, signal, fetcher)).source, "global");
  assert.ok(urls[1].startsWith("https://overpass.private.coffee/"));
});

test("coastal towns the coarse outline misses still use the Albania snapshot", async () => {
  assert.equal(inAlbaniaSnapshotArea({ lat: 41.3129, lon: 19.4458 }), false); // Durrës port
  for (const point of [{ lat: 41.3129, lon: 19.4458 }, { lat: 41.8167, lon: 19.6 }, { lat: 40.4661, lon: 19.4914 }]) {
    assert.notEqual(albaniaArea(point), "outside");
    let url = "";
    const result = await requestStations(point, 5000, new AbortController().signal, (async (input: RequestInfo | URL) => { url = String(input); return { ok: true, json: async () => fixture } as Response; }) as typeof fetch);
    assert.equal(result.source, "snapshot");
    assert.match(url, /workers\.dev/);
  }
  assert.equal(albaniaArea({ lat: 52.52, lon: 13.405 }), "outside");
});

test("a failing snapshot falls back to the public lookups instead of erroring", async () => {
  const urls: string[] = [];
  const fetcher = (async (input: RequestInfo | URL) => {
    urls.push(String(input));
    return urls.length === 1 ? { ok: false, status: 503 } as Response : { ok: true, json: async () => fixture } as Response;
  }) as typeof fetch;
  const result = await requestStations(center, 5000, new AbortController().signal, fetcher);
  assert.equal(result.source, "global");
  assert.match(urls[0], /workers\.dev/);
  assert.match(urls[1], /overpass\.private\.coffee/);
});

test("station request surfaces failure only when every provider fails; abort stops at once", async () => {
  let calls = 0;
  const failing = (async () => { calls++; return { ok: false, status: 503 } as Response; }) as typeof fetch;
  const signal = new AbortController().signal;
  await assert.rejects(requestStations(center, 5000, signal, failing), /http-503/);
  assert.equal(calls, 3);
  await assert.rejects(requestStations(center, 5000, signal, (async () => { throw new Error("offline"); }) as typeof fetch), /offline/);
  const aborted = new AbortController(); aborted.abort();
  await assert.rejects(requestStations(center, 5000, aborted.signal, (async (_, init) => { if (init?.signal?.aborted) throw new Error("aborted"); return {} as Response; }) as typeof fetch), /aborted/);
});

test("a border town outside the snapshot moves on to the global lookups", async () => {
  const urls: string[] = [];
  const fetcher = (async (input: RequestInfo | URL) => {
    urls.push(String(input));
    return { ok: true, json: async () => (urls.length === 1 ? { elements: [] } : fixture) } as Response;
  }) as typeof fetch;
  const result = await requestStations({ lat: 42.44, lon: 19.26 }, 5000, new AbortController().signal, fetcher); // Podgorica
  assert.equal(result.source, "global");
  assert.match(urls[0], /workers\.dev/);
  assert.equal(urls.length, 2);
});

test("international search falls back to Nominatim when Overpass answers with an error page", async () => {
  const urls: string[] = [];
  const nominatim = [
    { osm_type: "way", osm_id: 1, lat: "52.5210", lon: "13.4060", name: "Aral", extratags: { brand: "Aral", opening_hours: "24/7" } },
    { osm_type: "node", osm_id: 2, lat: "53.5000", lon: "13.4000", name: "Far away" },
  ];
  const fetcher = (async (input: RequestInfo | URL) => {
    urls.push(String(input));
    if (urls.length === 1) return { ok: true, json: async () => { throw new Error("Unexpected token <"); } } as unknown as Response;
    return { ok: true, json: async () => nominatim } as Response;
  }) as typeof fetch;
  const berlin = { lat: 52.52, lon: 13.405 };
  const result = await requestStations(berlin, 2000, new AbortController().signal, fetcher);
  assert.equal(result.source, "global");
  assert.match(urls[1], /nominatim\.openstreetmap\.org/);
  const parsed = parseStationSnapshot(result.json, berlin);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].brand, "Aral");
  assert.equal(parsed[0].isOpen24Hours, true);
  assert.equal(nominatimToElements("nope", berlin, 2000), null);
});

test("cache distinguishes current, stale and different centre/radius", () => {
  const now = Date.now();
  const raw = JSON.stringify({ savedAtUtc: new Date(now - 20 * 60_000).toISOString(), center, radiusM: 5000, stations: parseStationSnapshot(fixture, center), source: "snapshot" });
  assert.equal(readStationCache(raw, center, 5000, true, now), null);
  assert.equal(readStationCache(raw, center, 5000, false, now)?.stations.length, 3);
  assert.equal(readStationCache(raw, { lat: 42.3, lon: 19.5 }, 5000, false, now), null);
  assert.equal(readStationCache(raw, center, 2000, false, now), null);
});

test("Novosej known Albanian selection uses snapshot beyond coarse boundary", async () => {
 let url="";
 const result=await requestStations({lat:41.98278,lon:20.58806},5000,new AbortController().signal,async(input)=>{url=String(input);return {ok:true,json:async()=>({elements:[]})} as Response;},true);
 assert.equal(result.source,"snapshot");assert.match(url,/workers\.dev/);
});
