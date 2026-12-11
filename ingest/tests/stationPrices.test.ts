import assert from "node:assert/strict";
import { test } from "node:test";
import { frenchTimestamp, parseFranceXml } from "../providers/franceStations";
import { cellKey, cellsFor, decimalInput, pricedRows, stationQuery, trueSavings, type Manifest } from "../../shared/stationPrices";

test("French archive preserves exact grades, coordinates and observation provenance", () => {
  const xml = `<pdv_liste><pdv id="123" latitude="4885660" longitude="235220"><adresse>Rue Exemple</adresse><ville>Paris</ville>
  <prix nom="E10" maj="2026-12-11 09:48:16" valeur="1.921"/>
  <prix nom="Gazole" maj="2026-12-11 09:48:16" valeur="23.999"/>
  <prix nom="SP95" maj="2026-12-11 09:48:16" valeur="1.992"/><rupture nom="SP95"/>
  </pdv></pdv_liste>`;
  const result = parseFranceXml(xml, Date.parse("2026-12-11T12:00:00Z"));
  assert.equal(result.rejected, 1);
  assert.deepEqual(result.stations, [{ id: "fr-prix-carburants:123", lat: 48.8566, lon: 2.3522, address: "Rue Exemple", city: "Paris",
    prices: [{ grade: "E10", eur: "1.921", observedAt: "2026-12-11T08:48:16.000Z" }] }]);
  assert.equal(parseFranceXml(xml.replace("</pdv_liste>", xml.slice(xml.indexOf("<pdv "), xml.lastIndexOf("</pdv_liste>")) + "</pdv_liste>")).stations.length, 0);
  assert.equal(frenchTimestamp("2026-10-25 02:15:00"), null);
  assert.equal(frenchTimestamp("2026-03-29 02:15:00"), null);
  assert.equal(frenchTimestamp("2026-07-01 13:00:00"), "2026-07-01T11:00:00.000Z");
});

test("tiles stay bounded, cross grid edges and never send precise coordinates", async () => {
  const center = { lat: 48.75, lon: 2.25 };
  const station = { lat: 48.749, lon: 2.249, id: "fr-prix-carburants:12", city: "Paris", address: "Fixture", prices: [] };
  const cell = cellKey(station);
  assert.ok(cellsFor(center, 2000).includes(cell));
  assert.ok(cellsFor(center, 50000).length < 60);
  const version = "a".repeat(64);
  const manifest: Manifest = { schema: "karburanti.station-retail.v1", country: "FR", currency: "EUR", unit: "litre", version, checkedAt: new Date().toISOString(), cells: [cell] };
  let fail = false;
  let now = Date.parse(manifest.checkedAt);
  const seen: string[] = [];
  const search = stationQuery("https://example.test/fr", async input => {
    const url = String(input);
    seen.push(url);
    return fail ? new Response("", { status: 404 }) : Response.json(url.endsWith("latest.json") ? manifest : [station]);
  }, () => now);
  assert.equal((await search({ lat: 41.3275, lon: 19.8187 }, 5000)).status, "outside");
  assert.equal(seen.length, 0);
  const result = await search(center, 2000);
  assert.equal(result.status, "ok");
  if (result.status === "ok") assert.equal(result.stations[0].id, station.id);
  assert.deepEqual(seen, ["https://example.test/fr/latest.json", `https://example.test/fr/${version}/${cell}.json`]);
  fail = true;
  now += 16 * 60000;
  const cached = await search(center, 2000);
  assert.equal(cached.status === "ok" && cached.cached, true);
  assert.deepEqual(await search(center, 5000), { status: "unavailable" });
  now += 8 * 86400000;
  assert.deepEqual(await search(center, 2000), { status: "unavailable" });
  const missing = stationQuery("https://example.test/fr", async () => new Response("", { status: 404 }));
  assert.deepEqual(await missing(center, 2000), { status: "unavailable" });
});

test("only recent eligible prices sort ahead, and fallback is never comparable", () => {
  const station = { lat: 48.75, lon: 2.25, address: "Fixture", city: "Paris", id: "fr-prix-carburants:12" };
  const now = Date.parse("2026-12-11T12:00:00Z");
  const result = { status: "ok" as const, checkedAt: new Date(now).toISOString(), cached: false, stations: [
    { ...station, km: 1, prices: [{ grade: "E10" as const, eur: "1.00", observedAt: "2026-12-01T12:00:00Z" }] },
    { ...station, id: "fr-prix-carburants:13", km: 3, prices: [{ grade: "E10" as const, eur: "1.98", observedAt: "2026-12-11T11:00:00Z" }] },
  ] };
  assert.equal(pricedRows(result, "E10", "price", now)[0].id, "fr-prix-carburants:13");
  assert.ok(pricedRows({ ...result, cached: true }, "E10", "price", now).every(row => !row.comparable));
  assert.ok(pricedRows(result, "SP95", "price", now).every(row => !row.reading));
});

test("True Savings charges total extra distance once and keeps negative outcomes", () => {
  assert.equal(trueSavings(2, 1.8, 50, 100, 10, 2)?.net, -10);
  assert.equal(trueSavings(2, 1.8, 50, 0, 10, 2)?.breakEvenKm, 50);
  assert.equal(trueSavings(2, 2, 50, 0, 10, 2)?.net, 0);
  assert.equal(trueSavings(2, 2, 50, 10, 10, 2)?.breakEvenKm, null);
  assert.equal(trueSavings(2, 1.8, 50, -1, 10, 2), null);
  assert.equal(trueSavings(2, 1.8, 50, 0, 0, 2), null);
  assert.equal(decimalInput("7,5"), 7.5);
  assert.ok(Number.isNaN(decimalInput("")));
});
