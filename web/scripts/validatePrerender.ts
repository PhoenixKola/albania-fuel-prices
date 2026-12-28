import { growthPages } from "../src/config/growth";
/** Build gate: source-dated country copy must agree with crawlable HTML and FAQ JSON-LD. */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { COUNTRY_EDITORIAL } from "../src/config/countryContent";
import { countryPageContent } from "../src/config/countryPageContent";
import { countryMetaDescription } from "../src/config/countryMetaDescription";
import { isCountryIndexable } from "../src/generated/indexableCountries";
import type { LatestEurope } from "../src/models/fuel";
import { embedPath, euro, fuels, locales, markets, regionalFuelReport, themes } from "../src/config/regionalFuel";
import { SR_KOSOVO_PATH, srKosovoAnswer } from "../src/config/srKosovo";
import { FRANCE_TOOL_PATH } from "../src/config/franceTool";
import { calculatorNotice, regionalNotices } from "../src/config/regionalNotices";
import { loadEnv } from "vite";
import { validateStationAssets } from "./validateStationAssets";
import { calculateFuelDetour, DEFAULT_DETOUR } from "../src/models/fuelDetour";
import { fuelDetourCopy } from "../src/config/fuelDetourCopy";
import { DEFAULT_ALL_PER_EUR } from "../src/config/constants";
import { SQ_ALBANIA_PATH, EN_ALBANIA_PATH, albaniaSqModel, sqAlbaniaSchema } from "../src/config/localizedAlbania";
import { languageAlternates, pageLocale } from "../src/config/localizedPaths";

const dist = resolve(import.meta.dirname, "../dist");
const stationTiles = validateStationAssets(dist, { ...loadEnv("production", resolve(dist, ".."), "VITE_"), ...process.env });
if (stationTiles) console.log(`Validated ${stationTiles} France station tiles against the immutable manifest.`);
import { WEB_REFERENCE } from "../src/config/webReference";
const data: LatestEurope = WEB_REFERENCE;
// Legacy aggregator values are not licensed for the website; they must not leak into its HTML.
const legacy = JSON.parse(readFileSync(resolve(import.meta.dirname, "../../data/latest.json"), "utf8")) as LatestEurope;
const sitemap = readFileSync(resolve(dist, "sitemap.xml"), "utf8");
const required = [
  SQ_ALBANIA_PATH, FRANCE_TOOL_PATH, SR_KOSOVO_PATH, ...growthPages.map(page => page.path),
  "/", "/fuel-prices/albania", "/fuel-prices/kosovo", "/fuel-prices/greece",
  "/fuel-prices/italy", "/fuel-prices/croatia", "/fuel-prices/portugal",
  "/compare", "/trip-cost-calculator", "/fuel-detour-calculator", "/stations", "/road-status", "/market-report",
  "/insights/cross-border-fill-up-math", "/insights/how-albania-fuel-retail-market-works",
];
const escapeHtml = (value: string) => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const entries = [...sitemap.matchAll(/<loc>(.*?)<\/loc>\s*<lastmod>(.*?)<\/lastmod>/g)];
const indexed = new Map(entries.map(([, url, date]) => [new URL(url).pathname, date]));
assert.equal(indexed.size, entries.length, "Duplicate sitemap path");
for (const route of required) assert.ok(indexed.has(route), `Missing priority route ${route}`);
const titles = new Set<string>();
for (const [route, lastmod] of indexed) {
  const path = route === "/" ? resolve(dist, "index.html") : resolve(dist, `${route.slice(1)}.html`);
  const html = readFileSync(path, "utf8");
  if (route === "/fuel-prices/albania" || route === "/fuel-prices/kosovo") {
    const market = data.countries.find(row => row.country.toLowerCase() === route.split("/").at(-1))!;
    for (const value of [market.gasoline95_eur, market.diesel_eur]) if (value != null) assert.ok(html.includes(value.toFixed(3)), `${route}: accepted price`);
    const date = market.source_as_of ?? (market.provenance ? market.last_observed_at : data.as_of);
    if (date) assert.ok(html.includes(date), `${route}: market date`);
    const old = legacy.countries.find(row => row.country === market.country);
    if (market.provenance === "unavailable") for (const value of [old?.gasoline95_eur, old?.diesel_eur]) if (value != null) assert.ok(!html.includes(`€${value.toFixed(3)}`) && !html.includes(`${value.toFixed(3)} EUR`), `${route}: no legacy aggregator price`);
    for (const target of ["/compare", "/trip-cost-calculator", "/fuel-detour-calculator"]) assert.ok(html.includes(`href="${target}"`), `${route}: crawlable ${target}`);
  }
  const head = html.match(/<head>([\s\S]*?)<\/head>/)?.[1] ?? "";
  assert.ok(head.includes(`<meta name="eu-reference-as-of" content="${data.as_of}"`), `${route}: EU reference marker`);
  assert.ok(head.includes(`<meta name="data-as-of" content="${legacy.as_of}"`), `${route}: legacy data marker`);
  assert.doesNotMatch(html, /cargopedia/i, `${route}: no unlicensed source`);
  assert.doesNotMatch(html, /<!--\$\?-->|<template id="B:|hidden id="S:/, `${route}: content hidden until JavaScript runs`);
  const visible = html.slice(html.indexOf("<body")).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ");
  assert.doesNotMatch(visible, /\b(undefined|NaN|Infinity|Invalid Date)\b|\[object Object\]/, `${route}: unfilled value in the visible text`);
  assert.doesNotMatch(visible, /aggregator|agregator|daily (?:price )?(?:record|history)|historik(?:un|u)? ditor|regjistri i vet ditor/i, `${route}: outdated source wording`);
  if (route === "/trip-cost-calculator" && calculatorNotice("AL")?.notice.prices.diesel) assert.match(html, /class="tripTotal"[^>]*>€\d/, "The trip calculator must open with a filled budget");
  if (route === "/methodology") assert.ok(html.includes('id="data-status"'));
  if (route === "/") for (const link of ["/about", "/editorial-policy", "/disclaimer", "/daily-challenge", "/fuel-quiz"]) {
    assert.ok(html.includes(`href="${link}"`), `Missing homepage link to ${link}`);
  }
  const title = head.match(/<title>(.*?)<\/title>/)?.[1];
  assert.ok(title && !titles.has(title), `${route}: missing or duplicate title`);
  titles.add(title);
  const schema = JSON.parse(head.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1] ?? "null");
  const page = schema?.["@graph"]?.[0] ?? schema;
  assert.ok(page, `${route}: missing structured data`);
  assert.equal(page.dateModified, lastmod, `${route}: sitemap and structured update dates disagree`);
  assert.equal(page.inLanguage, html.match(/<html[^>]+lang="([^"]+)"/)?.[1], `${route}: structured language`);
  for (const [, target] of html.matchAll(/<a\b[^>]*\bhref="(\/[^"?#]*)/g)) {
    if (target === "/") continue;
    assert.ok(existsSync(resolve(dist, `.${target}.html`)) || existsSync(resolve(dist, `.${target}`)), `${route}: broken link to ${target}`);
  }
  const count = (pattern: RegExp) => [...head.matchAll(pattern)].length;
  assert.equal(count(/<title>/g), 1, `${route}: title`);
  assert.equal(count(/<meta name="description"/g), 1, `${route}: description`);
  assert.equal(count(/<link rel="canonical"/g), 1, `${route}: canonical`);
  assert.equal([...html.matchAll(/<h1\b/g)].length, 1, `${route}: H1`);
  assert.match(html, pageLocale(route) ? new RegExp(`<html[^>]+lang="${pageLocale(route)}"`) : route === "/sq" || route.startsWith("/sq/") ? /<html[^>]+lang="sq"/ : /<html[^>]+lang="en"/, `${route}: language`);
  if (route === SR_KOSOVO_PATH) assert.ok(html.includes(escapeHtml(srKosovoAnswer())), "Serbian Kosovo page: dated first answer");
  if (["/fuel-prices/kosovo", "/sq/cmimet-e-karburanteve-kosove"].includes(route)) assert.ok(html.includes(`href="${SR_KOSOVO_PATH}"`), `${route}: links to the Serbian page`);
  if (route === FRANCE_TOOL_PATH) {
    assert.match(html, /<h1[^>]*>Prix des carburants en France par station/);
    assert.match(html, /Licence Ouverte 2\.0/);
    assert.doesNotMatch(head, /hreflang/);
  }
  if (["/", SQ_ALBANIA_PATH, EN_ALBANIA_PATH, "/fuel-prices/kosovo"].includes(route)) {
    const notice = regionalNotices(route === "/fuel-prices/kosovo" ? "XK" : "AL")[0];
    if (notice) {
      assert.ok(html.includes(`dateTime="${notice.date}"`));
      for (const source of notice.sources) assert.ok(html.includes(escapeHtml(source.url)));
    }
  }
  assert.match(html, /<meta name="robots" content="index,follow/, `${route}: robots`);
  const canonical = `https://karburantisot.com${route === "/" ? "" : route}`;
  assert.ok(html.includes(`<link rel="canonical" href="${canonical}"`), `${route}: canonical destination`);
  assert.ok(sitemap.includes(`<loc>${canonical}</loc>`), `${route}: sitemap`);
  for (const alternate of languageAlternates(route)) assert.ok(head.includes(`<link rel="alternate" hreflang="${alternate.lang}" href="https://karburantisot.com${alternate.path}"`), `${route}: reciprocal ${alternate.lang}`);
  if (route === EN_ALBANIA_PATH) assert.ok(html.includes(`href="${SQ_ALBANIA_PATH}"`), "English page links to its Albanian counterpart");
  if (route === SQ_ALBANIA_PATH) {
    const model = albaniaSqModel(data);
    assert.ok(html.includes(escapeHtml(model.answer)), "Albanian page: accepted source-dated first answer");
    if (model.notice?.prices.diesel) assert.ok(html.includes(escapeHtml(model.faqs[1].answer)), "Dated 50 L budget");
    else for (const fuel of model.fuels) assert.ok(html.includes(escapeHtml(model.price(fuel.eur))), "Albanian page: accepted per-litre prices");
    for (const target of [EN_ALBANIA_PATH, "/methodology", "/sq/pikat-e-karburantit", "/sq/llogaritesi-i-karburantit", "/sq/cmimet-e-karburanteve-kosove", "/fuel-prices/greece"]) assert.ok(html.includes(`href="${target}"`), `Albanian crawlable link: ${target}`);
    const json = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    assert.ok(json);
    const expected = sqAlbaniaSchema(data) as Record<string, unknown>;
    const pageNode = (JSON.parse(json[1]) as { "@graph": Record<string, unknown>[] })["@graph"][0];
    for (const key of ["@type", "name", "description", "inLanguage", "dateModified", "mainEntity"]) assert.deepEqual(pageNode[key], expected[key], `Albanian schema ${key}`);
    for (const faq of model.faqs.filter((_, i) => i !== 3)) assert.ok(html.includes(escapeHtml(faq.answer)), "Albanian visible/schema FAQ parity");
    assert.ok(!html.includes("Country market briefing"), "Albanian page has no English editorial shell");
  }
  if (route === "/fuel-detour-calculator") {
    const copy = fuelDetourCopy.en;
    const fx = DEFAULT_ALL_PER_EUR;
    const result = calculateFuelDetour(DEFAULT_DETOUR, data, new Date(), fx);
    for (const phrase of [copy.title, copy.lede, copy.method, copy.limits,
      ...(result ? [
        ...(result.comparison.stale ? [copy.stale] : []),
        new Intl.NumberFormat("en-GB", { style: "currency", currency: "EUR" }).format(result.netDifference),
      ] : [copy.unavailable])]) {
      assert.ok(html.includes(escapeHtml(phrase)), `detour: visible shared content: ${phrase.slice(0, 24)}`);
    }
    assert.ok(readFileSync(resolve(dist, "compare.html"), "utf8").includes("/fuel-detour-calculator"), "detour: discoverable from Compare");
  }
  if (!route.startsWith("/fuel-prices/")) continue;
  const editorial = COUNTRY_EDITORIAL.find((country) => route.endsWith(`/${country.slug}`));
  assert.ok(editorial);
  assert.ok(isCountryIndexable(editorial.slug));
  const expectedDescription = countryMetaDescription(editorial.metaDescription, editorial.dataCountryName, data);
  assert.ok(head.includes(`<meta name="description" content="${escapeHtml(expectedDescription)}"`), `${route}: shared meta description`);
  const safe = countryPageContent(editorial, data, "en");
  for (const sentence of [safe.marketOverview, safe.borderAdvice, safe.sourceTransparency, ...safe.faqs.map((faq) => faq.answer)]) {
    assert.ok(html.includes(escapeHtml(sentence)), `${route}: shared visible copy`);
  }
  const script = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(script, `${route}: JSON-LD`);
  const parsed = JSON.parse(script[1]) as { "@graph"?: Array<{ "@type": string; mainEntity?: Array<{ name: string; acceptedAnswer: { text: string } }> }> };
  const faq = parsed["@graph"]?.find((node) => node["@type"] === "FAQPage");
  assert.deepEqual(faq?.mainEntity?.map((question) => ({ question: question.name, answer: question.acceptedAnswer.text })), safe.faqs);
}
console.log(`Validated ${indexed.size} indexable prerendered routes, sitemap entries and country FAQ parity.`);

const report = regionalFuelReport();
const marketReport = readFileSync(resolve(dist, "market-report.html"), "utf8");
assert.match(marketReport, /id="eu-weekly"/);
if (report.asOf) assert.ok(marketReport.includes(`dateTime="${report.asOf}"`));
assert.ok(!sitemap.includes("/embed/"));
// The daily live-site check reads these markers.
for (const [slug, market] of [["albania", "AL"], ["kosovo", "XK"]]) {
  assert.match(readFileSync(resolve(dist, `fuel-prices/${slug}.html`), "utf8"), new RegExp(`<section\\b[^>]*data-regional-market="${market}"[^>]*data-regional-prices="\\d+"`), `${slug}: regional availability marker`);
}
const headers = readFileSync(resolve(dist, "_headers"), "utf8");
assert.match(headers, /^\/\*\r?\n {2}X-Frame-Options: SAMEORIGIN/m);
for (const market of markets) for (const fuel of fuels) for (const lang of locales) for (const theme of themes) {
  const path = embedPath({ market, fuel, lang, theme });
  const html = readFileSync(resolve(dist, `.${path}.html`), "utf8");
  assert.ok(html.includes(`<html lang="${lang}" data-theme="${theme}">`));
  assert.match(html, /name="robots" content="noindex, follow"/);
  assert.match(html, /name="referrer" content="no-referrer"/);
  assert.ok(html.includes(report.source) && html.includes(report.license));
  assert.doesNotMatch(html, /<(script|iframe|img|link|object)\b/i);
  assert.ok(Buffer.byteLength(html) < 4_096);
  assert.ok(headers.includes(`${path}\n  ! X-Frame-Options\n  Content-Security-Policy:`));
  const price = report.rows.find(row => row.market === market && row.fuel === fuel)?.eurMilliPerL;
  if (!report.delayed && price != null) assert.ok(html.includes(euro(price / 1000, lang, 3)));
}
console.log("Validated regional data on the prerendered market report and 36 isolated noindex fuel widget variants.");
