import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as cheerio from "cheerio";
import { ROAD_DATA_CHECKED_AT, ROAD_ROUTES } from "../web/src/data/roadRoutes";

export type FeedItem = { title: string; url: string; publishedAt: string; text: string };
export type PendingNotice = { url: string; title: string; publishedAt: string; source: string; routes: string[] };
export type RoadScan = {
  checkedAt: string;
  manualReviewAt: string;
  sources: { id: string; url: string; ok: boolean; items: number }[];
  pending: PendingNotice[];
};

const SOURCES = [
  { id: "arrsh", name: "ARRSH", urls: ["https://www.arrsh.gov.al/feed"], titleMustMatch: false },
  { id: "state-police", name: "State Police", urls: [1, 2, 3].map(page => `https://asp.gov.al/feed/?paged=${page}`), titleMustMatch: true },
];

const ENGLISH = /\b(western|eastern|urban|approach|access|road|terminal|turnoff|final|pass|exit|reservoir|spring)\b/g;
const ROAD_EVENT = /(bllokohet|bllokim|e bllokuar|i bllokuar|devijim|devijohet|shemb|ortek|debor|reshqit|rreshqit|zinxhir|mbyllet|e mbyllur|nderpritet|nderprerje|permbyt|ndalohet (qarkullim|kalim|levizj)|kufizohet|punime)/;

export const norm = (text: string) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Albanian place names decline (Shkodër → Shkodrës), so match on a stem.
const stem = (name: string) => { const n = norm(name).replace(ENGLISH, "").replace(/\s+/g, " ").trim(); return n.slice(0, Math.max(4, n.length - 2)); };

export function routePlaces() {
  return ROAD_ROUTES.map(route => {
    const names = [route.from, route.to, ...route.geometry.map(point => point.label), ...route.routeSections.map(section => section.name)]
      .flatMap(name => (name ?? "").split(/[–/]/));
    const stems = [...new Set(names.map(stem).filter(value => value.length >= 4 && !/\d/.test(value) && value !== "tira"))];
    return { slug: route.slug, stems };
  });
}

export function matchRoutes(item: FeedItem, titleMustMatch: boolean, places = routePlaces()) {
  const text = norm(`${item.title} ${item.text}`);
  if (!ROAD_EVENT.test(titleMustMatch ? norm(item.title) : text)) return [];
  return places.filter(place => place.stems.some(value => text.includes(value))).map(place => place.slug);
}

export function parseFeed(xml: string): FeedItem[] {
  const $ = cheerio.load(xml, { xml: true });
  return $("item").toArray().map(node => {
    const item = $(node);
    const html = item.find("content\\:encoded").text() || item.find("description").text();
    const date = new Date(item.find("pubDate").text());
    return { title: item.find("title").text().trim(), url: item.find("link").text().trim(), publishedAt: Number.isNaN(date.getTime()) ? "" : date.toISOString(), text: cheerio.load(html).text() };
  }).filter(item => item.url && item.publishedAt);
}

export function nextScan(previous: RoadScan | null, results: { id: string; name: string; url: string; ok: boolean; items: FeedItem[]; titleMustMatch: boolean }[], now: Date, manualReviewAt = ROAD_DATA_CHECKED_AT): RoadScan {
  const reviewed = Date.parse(manualReviewAt);
  const pending = new Map<string, PendingNotice>();
  for (const row of previous?.pending ?? []) if (Date.parse(row.publishedAt) > reviewed) pending.set(row.url, row);
  for (const result of results) for (const item of result.items) {
    if (Date.parse(item.publishedAt) <= reviewed || pending.has(item.url)) continue;
    const routes = matchRoutes(item, result.titleMustMatch);
    if (routes.length) pending.set(item.url, { url: item.url, title: item.title, publishedAt: item.publishedAt, source: result.name, routes });
  }
  return {
    checkedAt: now.toISOString(),
    manualReviewAt,
    sources: results.map(({ id, url, ok, items }) => ({ id, url, ok, items: items.length })),
    pending: [...pending.values()].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)),
  };
}

async function fetchFeed(url: string) {
  const response = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 (compatible; fuel-road-check/1.0)" }, signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return parseFeed(await response.text());
}

async function main() {
  const file = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../data/road-scan.json");
  const previous = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) as RoadScan : null;
  const results = [];
  for (const source of SOURCES) {
    const items: FeedItem[] = [];
    let ok = true;
    for (const url of source.urls) {
      try { items.push(...await fetchFeed(url)); } catch (error) { ok = false; console.error(String(error)); }
    }
    results.push({ id: source.id, name: source.name, url: source.urls[0], ok: ok && items.length > 0, items, titleMustMatch: source.titleMustMatch });
  }
  const scan = nextScan(previous, results, new Date());
  fs.writeFileSync(file, JSON.stringify(scan, null, 2) + "\n");
  const failed = scan.sources.filter(source => !source.ok).map(source => source.id);
  const alerts = [
    ...failed.map(id => `- Source unavailable: ${id}. Routes keep their last manual review date.`),
    ...scan.pending.map(row => `- ${row.publishedAt.slice(0, 10)} · ${row.source}: [${row.title}](${row.url}) — routes: ${row.routes.join(", ")}`),
  ];
  console.log(alerts.join("\n") || "No new road notices.");
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `road_alerts<<EOF\n${alerts.join("\n") || "none"}\nEOF\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch(error => { console.error(error); process.exit(1); });
}
