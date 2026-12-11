export const XK_MINTI_SITEMAP = "https://minti.rks-gov.net/sitemap_index.xml";

/** Slugs of fuel-market announcements: oil products, fuel, price caps, margins. */
const FUEL_SLUG = /(naft|karburant|tavan|marzh)/i;

function entries(xml: string) {
  return [...xml.matchAll(/<(?:sitemap|url)>\s*<loc>([^<]+)<\/loc>(?:\s*<lastmod>([^<]+)<\/lastmod>)?/g)]
    .map((m) => ({ loc: m[1].trim(), lastmod: m[2]?.trim() ?? null }));
}

/** The news sitemap with the newest modification time. */
export function newestNewsSitemap(indexXml: string): string | null {
  const news = entries(indexXml).filter((e) => /^https:\/\/minti\.rks-gov\.net\/news-sitemap\d*\.xml$/.test(e.loc));
  if (!news.length) return null;
  return news.sort((a, b) => (b.lastmod ?? "").localeCompare(a.lastmod ?? "") || b.loc.localeCompare(a.loc, undefined, { numeric: true }))[0].loc;
}

/**
 * Fuel-related announcements modified after `afterIso`. These are review
 * candidates only: a news post is never imported as a rule automatically.
 */
export function fuelAnnouncementsSince(sitemapXml: string, afterIso: string): Array<{ url: string; lastmod: string }> {
  const after = Date.parse(afterIso);
  return entries(sitemapXml)
    .filter((e) => e.lastmod && /^https:\/\/minti\.rks-gov\.net\//.test(e.loc) && FUEL_SLUG.test(new URL(e.loc).pathname) && Date.parse(e.lastmod) > after)
    .map((e) => ({ url: e.loc, lastmod: e.lastmod! }));
}
