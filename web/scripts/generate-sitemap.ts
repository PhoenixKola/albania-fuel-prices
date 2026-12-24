/**
 * Generate sitemap.xml from the central route config (src/config/routes.ts)
 * plus the country editorial pages — the same sources the prerender uses, so
 * the sitemap can never drift from what is actually deployed.
 *
 * lastmod is honest: price-bearing pages use the data's as_of date (their HTML
 * genuinely changes with each data refresh); editorial pages use a maintained
 * lastmod date. Nothing is stamped with "today" just because a build ran.
 *
 * Run: npx tsx scripts/generate-sitemap.ts
 */

import { writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { STATIC_ROUTES, SITE_URL } from "../src/config/routes";
import { COUNTRY_EDITORIAL } from "../src/config/countryContent";
import { getPublishedArticles } from "../src/config/articles";
import { isCountryIndexable } from "../src/generated/indexableCountries";
import { loadPriceContext } from "./priceData";
import { ROAD_ROUTES } from "../src/data/roadRoutes";
import { pageLastmod } from "./pageLastmod";
import { regionalUpdate } from "../src/config/regionalNotices";
import { SQ_LOCALIZED_PUBLISHED, SQ_ROADS_PATH } from "../src/config/sqPaths";
import { EU_COUNTRIES, sqCountryPath } from "../src/config/euCountries";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIST = resolve(__dirname, "../dist");

type SitemapEntry = {
  path: string;
  priority: number;
  changefreq: string;
  lastmod: string;
};

async function main() {
  const ctx = await loadPriceContext();
  if (!ctx.ok || !/^\d{4}-\d{2}-\d{2}$/.test(ctx.asOf)) {
    throw new Error("Cannot generate price-page sitemap without a verified source date");
  }
  const dataLastmod = ctx.asOf;


  const entries: SitemapEntry[] = [
    ...STATIC_ROUTES.filter((r) => !r.noindex).map((r) => ({
      path: r.path,
      priority: r.priority,
      changefreq: r.changefreq,
      lastmod: pageLastmod(r, dataLastmod),
    })),
    // Countries with no upstream price data are noindexed — keep them out.
    ...COUNTRY_EDITORIAL.filter((c) => isCountryIndexable(c.slug)).map((c) => ({
      path: `/fuel-prices/${c.slug}`,
      priority: 0.8,
      changefreq: "daily",
      lastmod: [dataLastmod, c.lastmod, c.slug === "albania" ? regionalUpdate("AL") : c.slug === "kosovo" ? regionalUpdate("XK") : undefined]
        .filter(Boolean).sort().at(-1) ?? dataLastmod,
    })),
    ...getPublishedArticles().map((a) => ({
      path: `/insights/${a.slug}`,
      priority: 0.7,
      changefreq: "monthly" as const,
      lastmod: a.dateModified ?? a.datePublished,
    })),
    ...ROAD_ROUTES.filter((route) => route.indexable).flatMap((route) => [
      { path: `/road-status/${route.slug}`, priority: 0.7, changefreq: "weekly" as const, lastmod: route.lastCheckedAt.slice(0, 10) },
      { path: `${SQ_ROADS_PATH}/${route.slug}`, priority: 0.6, changefreq: "weekly" as const, lastmod: [route.lastCheckedAt.slice(0, 10), SQ_LOCALIZED_PUBLISHED].sort().at(-1)! },
    ]),
    ...EU_COUNTRIES.filter((country) => isCountryIndexable(country.slug)).map((country) => ({
      path: sqCountryPath(country),
      priority: 0.7,
      changefreq: "daily",
      lastmod: [dataLastmod, SQ_LOCALIZED_PUBLISHED].sort().at(-1)!,
    })),
  ];

  const urls = entries
    .map(
      (r) => `  <url>
    <loc>${SITE_URL}${r.path === "/" ? "" : r.path}</loc>
    <lastmod>${r.lastmod}</lastmod>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority.toFixed(1)}</priority>
  </url>`
    )
    .join("\n");

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;

  const outPath = resolve(DIST, "sitemap.xml");
  writeFileSync(outPath, sitemap, "utf-8");
  console.log(`✓ Generated sitemap.xml with ${entries.length} URLs → ${outPath}`);
}

await main();
