import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { parseFranceZip } from "./providers/franceStations";
import sources from "../data/v2/sources.json";
import { cellKey, eligible, type Manifest, type PricedStation } from "../shared/stationPrices";

async function main() {
  const source = sources.sources.find(s => s.id === "fr-prix-carburants");
  if (source?.automation !== "allowed" || source.redistribution !== "allowed") throw new Error("France station source is gated");
  const now = Date.now();
  const archive = process.argv[2];
  const out = resolve(process.argv[3] ?? "../web/public/station-data/fr");
  if (!archive) throw new Error("Pass a downloaded official ZIP or --fetch");
  let buffer: Buffer;
  if (archive === "--fetch") {
    const response = await fetch("https://donnees.roulez-eco.fr/opendata/instantane", {
      signal: AbortSignal.timeout(30000), headers: { "User-Agent": "KarburantiSot-ingest/2.0 (+https://karburantisot.com)" },
    });
    if (!response.ok || !response.body) throw new Error(`French source HTTP ${response.status}`);
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.length;
      if (size > 8_000_000) { await reader.cancel(); throw new Error("station archive too large"); }
      chunks.push(chunk.value);
    }
    buffer = Buffer.concat(chunks);
  } else buffer = readFileSync(archive);
  if (buffer.length > 8_000_000) throw new Error("station archive too large");
  const { stations, rejected, duplicates } = parseFranceZip(buffer, now);
  const allPrices = stations.flatMap(s => s.prices);
  const recent = allPrices.filter(p => eligible(p, now));
  if (stations.length < 8000 || recent.length < 5000 || duplicates > 10) throw new Error("Partial, stale or inconsistent French feed. Previous pointer retained.");
  const grouped = new Map<string, PricedStation[]>();
  for (const station of stations) {
    const key = cellKey(station);
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push(station);
  }
  const files = [...grouped].sort(([a],[b]) => a.localeCompare(b)).map(([key, rows]) => [key, JSON.stringify(rows)] as const);
  const version = createHash("sha256").update(JSON.stringify(files)).digest("hex");
  const manifest: Manifest = { schema: "karburanti.station-retail.v1", country: "FR", currency: "EUR", unit: "litre", version, checkedAt: new Date(now).toISOString(), cells: files.map(([key]) => key) };
  mkdirSync(resolve(out, version), { recursive: true });
  for (const [key, body] of files) {
    const path = resolve(out, version, `${key}.json`);
    writeFileSync(path + ".tmp", body);
    renameSync(path + ".tmp", path);
  }
  writeFileSync(resolve(out, "latest.tmp"), JSON.stringify(manifest));
  renameSync(resolve(out, "latest.tmp"), resolve(out, "latest.json"));
  const bytes = files.map(([, body]) => Buffer.byteLength(body));
  const gz = files.map(([, body]) => gzipSync(body).length);
  console.log(JSON.stringify({ checkedAt: manifest.checkedAt, stations: stations.length, readings: allPrices.length,
    recent: recent.length, rejected, duplicates, tiles: files.length, originalBytes: buffer.length,
    tileBytes: bytes.reduce((a,b) => a+b,0), maxTileBytes: Math.max(...bytes), gzipBytes: gz.reduce((a,b) => a+b,0),
    maxGzipBytes: Math.max(...gz), peakRssKiB: process.resourceUsage().maxRSS,
    latestObservedAt: allPrices.map(p => p.observedAt).sort().at(-1),
    sample: ["40500002","5100009","33114001"].map(id => stations.find(s => s.id.endsWith(":" + id))),
  }, null, 2));
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
