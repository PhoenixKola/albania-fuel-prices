/**
 * Prerender: writes one static HTML file per public route after `vite build` and `npm run build:ssr`.
 *
 * - Body: the real React app rendered for that URL (dist-ssr/entry-server.js); the client hydrates it.
 * - Head: route-specific title, description, canonical, hreflang, Open Graph and one JSON-LD graph.
 * - Output is flat (dist/foo.html), which Cloudflare Pages serves at /foo.
 */
import { growthPages, SQ_TRIP, PLANNER, SQ_PLANNER, SQ_STATIONS, SQ_KOSOVO } from "../src/config/growth";
import { buildRoadRealityPrerenderRoutes } from "./roadRealityPrerender";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadPriceContext, type PriceContext } from "./priceData";
import { writeFuelEmbeds } from "./fuelEmbeds";
import { pageLastmod } from "./pageLastmod";
import { regionalUpdate, regionalNotices } from "../src/config/regionalNotices";
import { SR_KOSOVO_PATH } from "../src/config/srKosovo";
import { FRANCE_TOOL_PATH } from "../src/config/franceTool";
import { SQ_ALBANIA_PATH, SQ_ALBANIA_PUBLISHED, sqAlbaniaSchema } from "../src/config/localizedAlbania";
import { languageAlternates, pageLocale } from "../src/config/localizedPaths";
import { COUNTRY_EDITORIAL } from "../src/config/countryContent";
import { countryPageContent } from "../src/config/countryPageContent";
import { countryMetaDescription } from "../src/config/countryMetaDescription";
import { STATIC_ROUTES as ROUTE_CONFIGS } from "../src/config/routes";
import { PLAY_STORE_URL } from "../src/config/constants";
import { SQ_HOME_PATH, SQ_ROADS_PATH, SQ_COUNTRY_PREFIX, SQ_EUROPE_PATH, SQ_LOCALIZED_PUBLISHED } from "../src/config/sqPaths";
import { EU_COUNTRIES, sqCountryDescription, sqCountryPath, sqCountryTitle } from "../src/config/euCountries";
import { getPublishedArticles } from "../src/config/articles";
import { ANALYSIS_META } from "../src/generated/analysisMeta";
import { isCountryIndexable } from "../src/generated/indexableCountries";

const BUILD_SHA = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const __dirname = dirname(fileURLToPath(import.meta.url));
const DIST = resolve(__dirname, "../dist");
const SITE_URL = "https://karburantisot.com";

// ─── Routes ─────────────────────────────────────────────────────────────────

const routeLang = (path: string) => pageLocale(path) ?? (path === SQ_HOME_PATH || path.startsWith("/sq/") ? "sq" : "en");

type RouteEntry = {
  path: string;
  title: string;
  description: string;
  jsonLdType: string;
  /** Real first-publish date of the page (from git history). */
  datePublished: string;
  /** Last meaningful editorial update; price-bearing pages use data as_of instead. */
  dateModified?: string;
  /** Content changes with the daily data refresh. */
  priceBearing?: boolean;
  /** Keep out of the index (and the sitemap). */
  noindex?: boolean;
  /** Country slug for country price pages in either language. */
  country?: string;
};

/** First-publish dates from git history for routes declared in src/config/routes.ts. */
const PUBLISHED: Record<string, string> = {
  "/": "2026-02-14", "/about": "2026-03-31", "/contact": "2026-03-31", "/privacy": "2026-03-31", "/terms": "2026-03-31",
  "/stations": "2026-04-01", "/compare": "2026-04-01", "/rankings": "2026-04-01",
  "/methodology": "2026-04-12", "/how-fuel-prices-work": "2026-04-12", "/europe-fuel-comparison": "2026-04-12", "/road-trip-fuel-guide": "2026-04-12",
  "/editorial-policy": "2026-06-05", "/disclaimer": "2026-06-05", "/daily-challenge": "2026-06-05", "/fuel-quiz": "2026-06-05",
  "/insights": "2026-07-10", "/market-report": "2026-08-05", "/trip-cost-calculator": "2026-09-09", "/albania-car-rental-guide": "2026-09-09",
  "/road-status": "2026-09-10", "/fuel-detour-calculator": "2026-10-20", [FRANCE_TOOL_PATH]: "2026-12-11", [SQ_ALBANIA_PATH]: SQ_ALBANIA_PUBLISHED,
  ...Object.fromEntries(growthPages.map(page => [page.path, "2026-12-17"])),
};

function configRoutes(): RouteEntry[] {
  return ROUTE_CONFIGS.map(route => ({
    path: route.path, title: route.title, description: route.description, jsonLdType: route.jsonLdType,
    datePublished: PUBLISHED[route.path] ?? route.lastmod ?? "2026-12-24", priceBearing: route.priceBearing, noindex: route.noindex,
  }));
}

function buildCountryRoutes(ctx: PriceContext): RouteEntry[] {
  return COUNTRY_EDITORIAL.map((c) => ({
    path: `/fuel-prices/${c.slug}`,
    title: c.metaTitle,
    description: countryMetaDescription(c.metaDescription, c.dataCountryName, ctx.latest),
    jsonLdType: "FAQPage",
    datePublished: "2026-05-26",
    dateModified: c.slug === "albania" || c.slug === "kosovo" ? regionalUpdate(c.slug === "albania" ? "AL" : "XK") ?? c.lastmod : c.lastmod,
    priceBearing: true,
    noindex: !isCountryIndexable(c.slug),
    country: c.slug,
  })).concat(EU_COUNTRIES.map((country) => ({
    path: sqCountryPath(country),
    title: sqCountryTitle(country),
    description: sqCountryDescription(country),
    jsonLdType: "FAQPage",
    datePublished: SQ_LOCALIZED_PUBLISHED,
    dateModified: SQ_LOCALIZED_PUBLISHED,
    priceBearing: true,
    noindex: !isCountryIndexable(country.slug),
    country: country.slug,
  })));
}

function buildInsightRoutes(): RouteEntry[] {
  return getPublishedArticles().map((a) => ({
    path: `/insights/${a.slug}`,
    title: a.seoTitle ? `${a.seoTitle} | Karburanti Sot` : `${a.text.en.title} | Karburanti Sot`,
    description: a.text.en.description,
    jsonLdType: "Article",
    datePublished: a.datePublished,
    dateModified: a.dateModified,
  }));
}

// ─── HTML generation ────────────────────────────────────────────────────────

function generateJsonLd(route: RouteEntry, description: string, ctx: PriceContext): string {
  if (route.path === SQ_ALBANIA_PATH) return JSON.stringify(sqAlbaniaSchema(ctx.latest));
  const canonical = `${SITE_URL}${route.path === "/" ? "" : route.path}`;

  const publisher = {
    "@type": "Organization",
    name: "Karburanti Sot",
    alternateName: "Fuel Today",
    "@id": SITE_URL + "/#publisher",
    url: SITE_URL,
  };

  const config = ROUTE_CONFIGS.find(item => item.path === route.path);
  const dateModified = config && ctx.ok ? pageLastmod(config, ctx.asOf)
    : [route.dateModified, route.datePublished, route.priceBearing && ctx.ok ? ctx.asOf : undefined]
      .filter((date): date is string => typeof date === "string").sort().pop();

  const commonDates = {
    datePublished: route.datePublished,
    dateModified,
  };

  if (route.jsonLdType === "FAQPage") {
    const editorial = COUNTRY_EDITORIAL.find((c) => c.slug === route.country);
    const lang = routeLang(route.path) === "sq" ? "sq" : "en";
    const mainEntity = editorial
      ? countryPageContent(editorial, ctx.latest, lang).faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        }))
      : [];

    const graph: Record<string, unknown>[] = [
      {
        "@type": "FAQPage",
        name: route.title,
        url: canonical,
        inLanguage: lang,
        description,
        publisher,
        ...commonDates,
        mainEntity,
      },
    ];

    // The crawler sees the same source-dated reference values as the visible page.
    const marketRow = editorial ? ctx.latest?.countries.find((row) => row.country === editorial.dataCountryName) : null;
    const marketDate = marketRow?.provenance === "historical-fallback" || marketRow?.provenance === "date-unverified"
      ? marketRow.source_as_of ?? null : marketRow?.source_as_of ?? ctx.asOf;
    if (editorial && ctx.ok && ctx.prices.has(editorial.dataCountryName)) {
      graph.push({
        "@type": "Dataset",
        name: `Fuel reference prices in ${editorial.label}`,
        description: `Country-level petrol (gasoline 95), diesel, and LPG reference prices in ${editorial.label}, in EUR per liter. ${marketRow?.provenance && marketRow.last_observed_at ? `Last observed ${marketRow.last_observed_at}; publication date unverified` : `Source date ${marketDate ?? "unverified"}`}; source publication schedules vary.`,
        url: canonical,
        dateModified: marketDate ?? undefined,
        isBasedOn: marketRow?.source_url ?? (marketRow?.provenance ? undefined : ctx.sourceUrl || undefined),
        creator: publisher,
        temporalCoverage: marketDate ? `${ANALYSIS_META.startDate}/${marketDate}` : undefined,
        measurementTechnique: marketRow?.provenance
          ? "Previously collected country-level reference values, normalised to EUR per liter; the source and publication date of this market's value are unverified."
          : "Weekly national consumer prices including taxes reported by EU member states to the European Commission, converted from EUR per 1,000 L to EUR per litre",
        isAccessibleForFree: true,
        variableMeasured: [
          ["gasoline95_eur", "Gasoline 95 reference price"],
          ["diesel_eur", "Diesel reference price"],
          ["lpg_eur", "LPG (autogas) reference price"],
        ]
          .filter(([key]) => typeof marketRow?.[key as "gasoline95_eur" | "diesel_eur" | "lpg_eur"] === "number")
          .map(([, name]) => ({ "@type": "PropertyValue", name, unitText: "EUR per litre" })),
      });
    }

    return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }, null, 2);
  }

  const base: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": route.jsonLdType,
    name: route.title,
    url: canonical,
    inLanguage: routeLang(route.path),
    description,
    publisher,
    ...commonDates,
  };

  if (route.path === SR_KOSOVO_PATH) base.isBasedOn = regionalNotices("XK")[0]?.sources.map(source => source.url);
  if (growthPages.some(page => page.path === route.path)) {
    const latest = regionalNotices(route.path === SQ_KOSOVO ? "XK" : "AL")[0];
    if (route.path === SQ_STATIONS) base.isBasedOn = ["https://www.openstreetmap.org/copyright", "https://www.geonames.org/"];
    else if (latest && route.path !== SQ_TRIP) base.isBasedOn = latest.sources.map(source => source.url);
  }
  if (route.jsonLdType === "Article") {
    base.author = {
      "@type": "Organization",
      name: "Karburanti Sot",
      url: `${SITE_URL}/about`,
      };
    base.headline = route.title;
  }

  return JSON.stringify(base, null, 2);
}

const ORGANIZATION = {
  "@type": "Organization",
  "@id": SITE_URL + "/#publisher",
  name: "Karburanti Sot",
  alternateName: "Fuel Today",
  url: SITE_URL + "/",
  logo: { "@type": "ImageObject", url: SITE_URL + "/logo.png", width: 300, height: 300 },
  sameAs: [PLAY_STORE_URL],
};
const WEBSITE = {
  "@type": "WebSite",
  "@id": SITE_URL + "/#website",
  name: "Karburanti Sot",
  alternateName: ["Fuel Today", "karburantisot.com"],
  url: SITE_URL + "/",
  inLanguage: ["en", "sq"],
  publisher: { "@id": SITE_URL + "/#publisher" },
};
const WEB_APPS = new Set(["/trip-cost-calculator", "/fuel-detour-calculator", PLANNER, SQ_TRIP, SQ_PLANNER]);

/** Short visible name for a breadcrumb: the page title without the brand suffix. */
function crumbName(title: string) {
  return title.split(" | ")[0].split(" — ")[0].trim();
}

export function breadcrumbTrail(path: string, title: string): { name: string; path: string }[] {
  if (path === "/" || path === SQ_HOME_PATH) return [];
  const sq = path.startsWith("/sq/");
  const trail = [{ name: sq ? "Kreu" : "Home", path: sq ? SQ_HOME_PATH : "/" }];
  if (path.startsWith("/road-status/")) trail.push({ name: "Road status", path: "/road-status" });
  if (path.startsWith(SQ_ROADS_PATH + "/")) trail.push({ name: "Gjendja e rrugëve", path: SQ_ROADS_PATH });
  if (path.startsWith("/insights/")) trail.push({ name: "Insights", path: "/insights" });
  if (path.startsWith("/fuel-prices/") || path.startsWith(SQ_COUNTRY_PREFIX)) trail.push({ name: sq ? "Çmimet në Evropë" : "Europe fuel prices", path: sq ? SQ_EUROPE_PATH : "/rankings" });
  if (trail.some(item => item.path === path)) return trail;
  return [...trail, { name: crumbName(title), path }];
}

/** Wraps a page's own schema in one graph with the site, publisher and breadcrumb. The page node stays first. */
function siteGraph(route: RouteEntry, pageJson: string): string {
  const parsed = JSON.parse(pageJson) as Record<string, unknown> & { "@graph"?: Record<string, unknown>[] };
  const nodes = parsed["@graph"] ?? [Object.fromEntries(Object.entries(parsed).filter(([key]) => key !== "@context"))];
  const canonical = `${SITE_URL}${route.path === "/" ? "" : route.path}`;
  const page = nodes[0];
  if (page["@type"] === "WebSite") page["@type"] = "WebPage";
  page["@id"] = canonical + "#webpage";
  page.isPartOf = { "@id": WEBSITE["@id"] };
  page.publisher = { "@id": ORGANIZATION["@id"] };
  const trail = breadcrumbTrail(route.path, route.title);
  if (trail.length) {
    page.breadcrumb = { "@id": canonical + "#breadcrumb" };
    nodes.push({ "@type": "BreadcrumbList", "@id": canonical + "#breadcrumb", itemListElement: trail.map((item, index) => ({
      "@type": "ListItem", position: index + 1, name: item.name, item: `${SITE_URL}${item.path === "/" ? "/" : item.path}`,
    })) });
  }
  if (WEB_APPS.has(route.path)) nodes.push({
    "@type": "WebApplication", name: crumbName(route.title), url: canonical, applicationCategory: "TravelApplication",
    operatingSystem: "Any", browserRequirements: "Requires JavaScript", inLanguage: page.inLanguage,
    isAccessibleForFree: true, offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" }, publisher: { "@id": ORGANIZATION["@id"] },
  });
  for (const node of nodes) if ((node.creator as { "@id"?: string } | undefined)?.["@id"] === ORGANIZATION["@id"]) node.creator = { "@id": ORGANIZATION["@id"] };
  nodes.push(WEBSITE, ORGANIZATION);
  return JSON.stringify({ "@context": "https://schema.org", "@graph": nodes }, null, 2);
}

function generateHead(route: RouteEntry, description: string, ctx: PriceContext): string {
  const canonical = `${SITE_URL}${route.path === "/" ? "" : route.path}`;

  const robots = route.noindex
    ? "noindex,follow"
    : "index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1";

  return `
    <title>${escapeHtml(route.title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <meta name="robots" content="${robots}" />
    <link rel="canonical" href="${canonical}" />
    ${languageAlternates(route.path).map(a => `<link rel="alternate" hreflang="${a.lang}" href="${SITE_URL}${a.path}" />`).join("\n    ")}
    <meta name="data-as-of" content="${ANALYSIS_META.legacyAsOf}" />
    <meta name="eu-reference-as-of" content="${ANALYSIS_META.asOf}" />
    <meta name="build-date" content="${new Date().toISOString().slice(0, 10)}" />
    <meta name="build-sha" content="${BUILD_SHA}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Karburanti Sot" />
    <meta property="og:title" content="${escapeHtml(route.title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:url" content="${canonical}" />
    <meta property="og:image" content="${SITE_URL}/og.jpg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(route.title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${SITE_URL}/og.jpg" />
    <script type="application/ld+json">
${siteGraph(route, generateJsonLd(route, description, ctx))}
    </script>
  `;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

// ─── Main ───────────────────────────────────────────────────────────────────

/**
 * Strip ALL template SEO tags (title, description, robots, canonical,
 * hreflang, og:* and twitter:*) so every prerendered page carries
 * exactly one, route-specific set. Patterns tolerate multi-line tags.
 */
function stripTemplateSeoTags(html: string): string {
  return html
    .replace(/<title>[\s\S]*?<\/title>\s*/g, "")
    .replace(/<meta\s+name="(description|robots|twitter:[^"]*)"[\s\S]*?\/>\s*/g, "")
    .replace(/<meta\s+property="og:[^"]*"[\s\S]*?\/>\s*/g, "")
    .replace(/<link\s+rel="(canonical|alternate)"[^>]*\/>\s*/g, "");
}

async function main() {
  const ssrEntry = resolve(__dirname, "../dist-ssr/entry-server.js");
  if (!existsSync(ssrEntry)) {
    console.error("dist-ssr/entry-server.js not found. Run `npm run build:ssr` first.");
    process.exit(1);
  }
  const { render } = (await import(pathToFileURL(ssrEntry).href)) as { render: (url: string) => Promise<string> };
  const templatePath = resolve(DIST, "index.html");
  if (!existsSync(templatePath)) {
    console.error("dist/index.html not found. Run `vite build` first.");
    process.exit(1);
  }

  const ctx = await loadPriceContext();
  if (ctx.ok) {
    console.log(`✓ Loaded price data as of ${ctx.asOf} (${ctx.prices.size} countries)`);
  }

  const template = stripTemplateSeoTags(readFileSync(templatePath, "utf-8"));

  // Prerendering overwrites dist/index.html (the "/" route), so this script
  // can only run against a fresh `vite build` output — never twice in a row.
  if (!template.includes('<div id="root"></div>')) {
    console.error(
      "dist/index.html has no empty root div — it was already prerendered. Run `vite build` first."
    );
    process.exit(1);
  }

  const routes = [...configRoutes(), ...buildRoadRealityPrerenderRoutes(), ...buildCountryRoutes(ctx), ...buildInsightRoutes()];

  let count = 0;
  for (const route of routes) {
    const head = generateHead(route, route.description, ctx);

    // React emits resource hints (image preloads) ahead of the markup; they belong in <head>.
    const markup = await render(route.path);
    const hints = markup.match(/^(?:<link [^>]*\/>)*/)?.[0] ?? "";
    let html = template.replace("</head>", `${head}${hints}\n  </head>`);
    html = html.replace('<html lang="en"', `<html lang="${routeLang(route.path)}"`);

    html = html.replace('<div id="root"></div>', `<div id="root" data-ssr="${route.path}">${markup.slice(hints.length)}</div>`);

    // Flat .html output: Cloudflare Pages serves /foo from foo.html with a
    // direct 200 (and 308s /foo/ -> /foo), matching the slashless canonicals.
    const outFile =
      route.path === "/"
        ? resolve(DIST, "index.html")
        : resolve(DIST, `${route.path.slice(1)}.html`);
    mkdirSync(dirname(outFile), { recursive: true });
    writeFileSync(outFile, html, "utf-8");
    count++;
  }

  writeFuelEmbeds(DIST);
  // Same-origin copy of the accepted bulletin for the app's explicit refresh; identical to the build input.
  mkdirSync(resolve(DIST, "data"), { recursive: true });
  writeFileSync(resolve(DIST, "data/notice-prices.json"), JSON.stringify([...regionalNotices("AL"), ...regionalNotices("XK")]));
  writeFileSync(resolve(DIST, "data/eu-weekly.v1.json"), readFileSync(resolve(__dirname, "../../data/v2/eu-weekly.json")));
  console.log(`✓ Prerendered ${count} routes to ${DIST}`);
}

await main();
