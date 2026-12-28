import { fuelPages, growthPages, SQ_TRIP } from "./growth";
import { FR_STATION_PILOT } from "./features";
import { FRANCE_TOOL_DESCRIPTION, FRANCE_TOOL_PATH, FRANCE_TOOL_TITLE } from "./franceTool";
import { SR_KOSOVO_DESCRIPTION, SR_KOSOVO_PATH, SR_KOSOVO_PUBLISHED, SR_KOSOVO_TITLE } from "./srKosovo";
import { SQ_EUROPE_PATH, SQ_HOME_PATH, SQ_ROADS_PATH } from "./sqPaths";
import { SQ_ALBANIA_PATH, SQ_ALBANIA_TITLE, SQ_ALBANIA_DESCRIPTION, SQ_ALBANIA_UPDATED } from "./localizedAlbania";
/**
 * Central route configuration — single source of truth for all public routes,
 * their SEO metadata, JSON-LD types, and prerender/sitemap eligibility.
 */

export type RouteConfig = {
  path: string;
  title: string;
  description: string;
  priority: number;
  changefreq: "daily" | "weekly" | "monthly" | "yearly";
  jsonLdType: "WebSite" | "WebPage" | "Article" | "FAQPage" | "ContactPage";
  noindex?: boolean;
  /** Page content includes source-dated price data (sitemap lastmod = data as_of). */
  priceBearing?: boolean;
  /** Last meaningful editorial update, for non-price-bearing pages. */
  lastmod?: string;
};

export const SITE_URL = "https://karburantisot.com";
export const SITE_NAME = "Karburanti Sot";

export const STATIC_ROUTES: RouteConfig[] = [
  ...growthPages.map(({ path, title, description }): RouteConfig => ({
    path, title, description, priority: 0.8, changefreq: "daily", jsonLdType: "WebPage",
    priceBearing: path === SQ_TRIP, lastmod: fuelPages.some(page => page.path === path) ? "2026-12-28" : "2026-12-17",
  })),
  { path: FRANCE_TOOL_PATH, title: FRANCE_TOOL_TITLE, description: FRANCE_TOOL_DESCRIPTION, priority: 0.8, changefreq: "daily", jsonLdType: "WebPage", lastmod: "2026-12-11" },
  { path: SR_KOSOVO_PATH, title: SR_KOSOVO_TITLE, description: SR_KOSOVO_DESCRIPTION, priority: 0.8, changefreq: "daily", jsonLdType: "WebPage", lastmod: SR_KOSOVO_PUBLISHED },
  { path: SQ_ALBANIA_PATH, title: SQ_ALBANIA_TITLE, description: SQ_ALBANIA_DESCRIPTION, priority: 0.9, changefreq: "weekly", jsonLdType: "WebPage", priceBearing: true, lastmod: SQ_ALBANIA_UPDATED },
  {
    path: "/road-status",
    title: "Albania Road Conditions & Route Status | Karburanti Sot",
    description: "Check sourced road closures, restrictions, route sections and verification dates for important driving routes across Albania.",
    priority: 0.9, changefreq: "weekly", jsonLdType: "WebPage", lastmod: "2026-12-11",
  },
  {
    path: "/trip-cost-calculator",
    title: "Trip Fuel Cost Calculator | Albania & Europe | Karburanti Sot",
    description: "Estimate fuel cost across Albania and Europe: enter distance by country, vehicle consumption and fuel type. See dated EUR/ALL reference prices and share a route.",
    priority: 0.9, changefreq: "daily", jsonLdType: "WebPage", priceBearing: true, lastmod: "2026-09-09",
  },
  {
    path: "/fuel-detour-calculator",
    title: "Fuel Detour Calculator | Extra Driving vs Price Gap | Karburanti Sot",
    description: "Compare pump prices or dated fuel references in Albania, Kosovo, Greece, Italy and Croatia. See how much extra driving costs in euros and lek.",
    priority: 0.7, changefreq: "daily", jsonLdType: "WebPage", priceBearing: true, lastmod: "2026-10-20",
  },
  {
    path: "/albania-car-rental-guide",
    title: "Renting a Car in Albania: Fuel Budget & Rental Checklist | Karburanti Sot",
    description: "Plan an Albania car rental with a dated fuel-budget example and practical questions about fuel policies, deposits, protection and cross-border journeys.",
    priority: 0.8, changefreq: "daily", jsonLdType: "Article", priceBearing: true, lastmod: "2026-09-09",
  },
  {
    path: "/",
    title: "Fuel Prices in Albania & Europe | Petrol, Diesel & LPG",
    description:
      "See dated fuel prices for Albania and Kosovo, compare weekly EU fuel prices, find nearby stations and estimate your trip cost.",
    priority: 1.0,
    changefreq: "daily",
    jsonLdType: "WebSite",
    priceBearing: true,
  },
  {
    path: SQ_HOME_PATH,
    title: "Çmimet e karburanteve sot në Shqipëri dhe Evropë | Karburanti Sot",
    description: "Çmimet me datë të naftës, benzinës dhe gazit në Shqipëri dhe Kosovë, çmimet javore të BE-së, stacionet afër dhe kostoja e udhëtimit tuaj.",
    priority: 1.0, changefreq: "daily", jsonLdType: "WebSite", priceBearing: true, lastmod: "2026-12-24",
  },
  {
    path: SQ_EUROPE_PATH,
    title: "Çmimet e karburanteve në Evropë: renditja e vendeve | Karburanti Sot",
    description: "Renditja javore e çmimeve të benzinës 95, naftës dhe LPG-së në 27 shtetet e BE-së, nga buletini i Komisionit Evropian, me mesataren dhe ndryshimet.",
    priority: 0.8, changefreq: "daily", jsonLdType: "WebPage", priceBearing: true, lastmod: "2026-12-24",
  },
  {
    path: SQ_ROADS_PATH,
    title: "Gjendja e rrugëve në Shqipëri: mbyllje dhe kufizime | Karburanti Sot",
    description: "Mbylljet, kufizimet dhe seksionet e rrugëve kryesore në Shqipëri, me burimet zyrtare dhe datën e kontrollit të fundit.",
    priority: 0.8, changefreq: "weekly", jsonLdType: "WebPage", lastmod: "2026-12-24",
  },
  {
    path: "/stations",
    title: "Fuel Stations Near Me | Map, Distance & Opening Hours",
    description: FR_STATION_PILOT
      ? "Find mapped fuel stations, straight-line distance and listed opening hours. In France, see station prices reported to the official French fuel-price feed."
      : "Find mapped fuel stations nearby, approximate straight-line distance and available listed opening hours. Station-level pump prices are not provided.",
    priority: 0.8,
    changefreq: "daily",
    jsonLdType: "WebPage",
    lastmod: "2026-10-20",
  },
  {
    path: "/compare",
    title: "Compare Fuel Prices Across Countries | Karburanti Sot",
    description:
      "Compare weekly EU-27 petrol, diesel and LPG reference prices from the European Commission by country and fuel. See EUR/L differences; pump prices vary.",
    priority: 0.8,
    changefreq: "daily",
    jsonLdType: "WebPage",
    priceBearing: true,
  },
  {
    path: "/rankings",
    title: "Europe Fuel Price Rankings | Karburanti Sot",
    description:
      "Rank comparable EU-27 fuel reference prices by fuel and see the European Commission observation week.",
    priority: 0.8,
    changefreq: "daily",
    jsonLdType: "WebPage",
    priceBearing: true,
  },
  {
    path: "/about",
    title: "About Karburanti Sot (Fuel Today)",
    description:
      "Learn why Karburanti Sot exists, who maintains it, data principles, editorial approach, and how corrections are handled for Albania and European fuel prices.",
    priority: 0.8,
    changefreq: "monthly",
    jsonLdType: "WebPage",
    lastmod: "2026-09-09",
  },
  {
    path: "/contact",
    title: "Contact Karburanti Sot",
    description:
      "Contact Karburanti Sot for data corrections, partnerships, or website feedback related to Albania and European fuel price comparisons.",
    priority: 0.8,
    changefreq: "monthly",
    jsonLdType: "ContactPage",
    lastmod: "2026-03-31",
  },
  {
    path: "/methodology",
    title: "Methodology | How Karburanti Sot Collects and Updates Data",
    description:
      "Review data sources, update frequency, fuel definitions, and limitations behind Karburanti Sot's Albania and Europe fuel price comparison data.",
    priority: 0.8,
    changefreq: "monthly",
    jsonLdType: "Article",
    lastmod: "2026-07-10",
  },
  {
    path: "/how-fuel-prices-work",
    title: "How Fuel Prices Work in Albania and Europe | Karburanti Sot",
    description:
      "Understand how crude oil, refining, taxes, transport, FX rates, and local demand shape petrol, diesel, and LPG prices across the Balkans and Europe.",
    priority: 0.8,
    changefreq: "monthly",
    jsonLdType: "Article",
    lastmod: "2026-04-12",
  },
  {
    path: "/europe-fuel-comparison",
    title: "Why Fuel Prices Differ Across Europe | Karburanti Sot",
    description:
      "Why the same litre of petrol or diesel costs more in one European country than another: tax, transport, currency, and how to plan your next border crossing.",
    priority: 0.9,
    changefreq: "monthly",
    jsonLdType: "Article",
    lastmod: "2026-04-12",
  },
  {
    path: "/road-trip-fuel-guide",
    title: "Road Trip Fuel Cost Guide from Albania | Karburanti Sot",
    description:
      "Estimate road trip fuel costs from Albania with practical route examples, consumption assumptions, and cross-border petrol and diesel price context.",
    priority: 0.9,
    changefreq: "monthly",
    jsonLdType: "Article",
    lastmod: "2026-09-09",
  },
  {
    path: "/privacy",
    title: "Privacy Policy | Karburanti Sot",
    description:
      "Read the Karburanti Sot privacy policy, including data usage, local storage behavior, advertising disclosures, and contact details.",
    priority: 0.4,
    changefreq: "yearly",
    jsonLdType: "WebPage",
    lastmod: "2026-10-21",
  },
  {
    path: "/terms",
    title: "Terms of Use | Karburanti Sot",
    description:
      "Review Karburanti Sot terms of use, informational data limitations, acceptable usage, and liability boundaries for fuel price guidance.",
    priority: 0.4,
    changefreq: "yearly",
    jsonLdType: "WebPage",
    lastmod: "2026-09-09",
  },
  {
    path: "/daily-challenge",
    title: "Daily Challenge — 5 Fuel Price Questions | Karburanti Sot",
    description:
      "Test yourself with today's 5 fuel price questions. Same questions for everyone, refreshes daily. Compare petrol and diesel prices across Europe.",
    priority: 0.8,
    changefreq: "daily",
    jsonLdType: "WebPage",
    priceBearing: true,
  },
  {
    path: "/fuel-quiz",
    title: "Fuel Price Quiz — Which Country Has Cheaper Fuel? | Karburanti Sot",
    description:
      "Test your knowledge of dated European petrol and diesel reference prices. Guess the lower country-level value and track your score and streak.",
    priority: 0.8,
    changefreq: "weekly",
    jsonLdType: "WebPage",
    priceBearing: true,
  },
  {
    path: "/market-report",
    title: "European Fuel Market Report | Karburanti Sot",
    description:
      "European diesel trends and a dated EU bulletin briefing with 50-litre petrol and diesel budgets for Greece, Croatia and Italy.",
    priority: 0.9,
    changefreq: "daily",
    jsonLdType: "Article",
    priceBearing: true,
  },
  {
    path: "/insights",
    title: "Fuel Price Guides for Albania | Costs, Borders & LPG",
    description:
      "Practical fuel guides for Albania: how prices work after the price board, when crossing a border to fill up pays off, and petrol, diesel and LPG cost per 100 km.",
    priority: 0.8,
    changefreq: "weekly",
    jsonLdType: "WebPage",
    lastmod: "2026-12-21",
  },
  {
    path: "/editorial-policy",
    title: "Editorial Policy | Karburanti Sot",
    description:
      "How Karburanti Sot selects, produces and maintains its content: data sourcing standards, editorial independence, accuracy principles and corrections.",
    priority: 0.5,
    changefreq: "yearly",
    jsonLdType: "WebPage",
    lastmod: "2026-09-09",
  },
  {
    path: "/disclaimer",
    title: "Disclaimer | Karburanti Sot",
    description:
      "Read the Karburanti Sot disclaimer: fuel price data is informational only, trip estimates are approximate, and no financial advice is provided.",
    priority: 0.4,
    changefreq: "yearly",
    jsonLdType: "WebPage",
    lastmod: "2026-09-09",
  },
];

export function getRouteConfig(path: string): RouteConfig | undefined {
  return STATIC_ROUTES.find((r) => r.path === path);
}

export function getAllPrerenderPaths(): string[] {
  return STATIC_ROUTES.map((r) => r.path);
}
