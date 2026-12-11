import test from "node:test";
import assert from "node:assert/strict";
import { matchRoutes, nextScan, parseFeed, type FeedItem } from "../roadScan";

const item = (title: string, text: string, publishedAt = "2026-12-12T09:00:00.000Z"): FeedItem => ({ title, text, publishedAt, url: `https://example.test/${encodeURIComponent(title)}` });

test("matches declined place names only alongside a road event", () => {
  assert.deepEqual(matchRoutes(item("NJOFTIM", "Rruga Qafë Thorë–Thethit e bllokuar nga orteket."), false).sort(), ["shkoder-theth", "tirana-theth"]);
  assert.deepEqual(matchRoutes(item("NJOFTIM", "Takim me banorët e Thethit."), false), []);
  assert.deepEqual(matchRoutes(item("Vlorë/Monitorim intensiv i qarkullimit", "Bllokohet automjeti në Vlorë."), true), []);
});

test("keeps unreviewed notices across scans and drops them after a manual review", () => {
  const source = { id: "arrsh", name: "ARRSH", url: "", ok: true, titleMustMatch: false };
  const notice = item("NJOFTIM", "Punime në aksin Librazhd–Prrenjas, devijim i qarkullimit.");
  const first = nextScan(null, [{ ...source, items: [notice] }], new Date("2026-12-12T10:00:00Z"), "2026-12-11T00:00:00Z");
  assert.equal(first.pending.length, 1);
  assert.ok(first.pending[0].routes.includes("tirana-pogradec"));
  const second = nextScan(first, [{ ...source, items: [] }], new Date("2026-12-13T10:00:00Z"), "2026-12-11T00:00:00Z");
  assert.equal(second.pending.length, 1);
  const reviewed = nextScan(second, [{ ...source, items: [notice] }], new Date("2026-12-14T10:00:00Z"), "2026-12-13T00:00:00Z");
  assert.equal(reviewed.pending.length, 0);
});

test("parses RSS items with encoded content", () => {
  const xml = `<rss xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel><item><title>NJOFTIM</title><link>https://www.arrsh.gov.al/njoftim-1.html</link><pubDate>Thu, 19 Nov 2026 12:49:17 +0000</pubDate><content:encoded><![CDATA[<p>Punime në Superstradën Tiranë–Durrës</p>]]></content:encoded></item></channel></rss>`;
  const [row] = parseFeed(xml);
  assert.equal(row.publishedAt, "2026-11-19T12:49:17.000Z");
  assert.match(row.text, /Superstradën/);
});
