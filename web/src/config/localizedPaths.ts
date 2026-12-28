import { languagePairs, SQ_KOSOVO } from "./growth";
import { EN_ALBANIA_PATH, SQ_ALBANIA_PATH } from "./localizedAlbania";
import { SQ_EUROPE_PATH, SQ_HOME_PATH, SQ_ROADS_PATH } from "./sqPaths";
import { EU_COUNTRIES, euCountryBySlug, sqCountryPath } from "./euCountries";
import { ROAD_ROUTES } from "../data/roadRoutes";
import { FRANCE_TOOL_PATH } from "./franceTool";
import { SR_KOSOVO_PATH } from "./srKosovo";
import type { Lang } from "../models/i18n";

/** English and Albanian versions of the same page, [en, sq]. */
const pairs: [string, string][] = [
  ["/", SQ_HOME_PATH],
  [EN_ALBANIA_PATH, SQ_ALBANIA_PATH],
  ["/rankings", SQ_EUROPE_PATH],
  ["/road-status", SQ_ROADS_PATH],
  ...ROAD_ROUTES.map((route): [string, string] => [`/road-status/${route.slug}`, `${SQ_ROADS_PATH}/${route.slug}`]),
  ...EU_COUNTRIES.map((country): [string, string] => [`/fuel-prices/${country.slug}`, sqCountryPath(country)]),
  ...languagePairs.map(([en, sq]): [string, string] => [en, sq]),
];

export function pairedPath(path: string) {
  return pairs.find(pair => pair.includes(path))?.find(other => other !== path) ?? null;
}

/** Language of the standalone pages that exist outside the English and Albanian site. */
export const pageLocale = (path: string) => path === FRANCE_TOOL_PATH ? "fr" : path === SR_KOSOVO_PATH ? "sr" : undefined;

/** hreflang alternates for a page that exists in several languages; English is the default. */
export function languageAlternates(path: string) {
  const pair = pairs.find(item => item.includes(path === SR_KOSOVO_PATH ? SQ_KOSOVO : path));
  return pair ? [{ lang: "en", path: pair[0] }, { lang: "sq", path: pair[1] }, ...(pair[1] === SQ_KOSOVO ? [{ lang: "sr", path: SR_KOSOVO_PATH }] : []), { lang: "x-default", path: pair[0] }] : [];
}

export const isPairedEnglishPath = (path: string) => pairs.some(([en]) => en === path);

export const homePath = (lang: Lang) => lang === "sq" ? SQ_HOME_PATH : "/";
export const rankingsPath = (lang: Lang) => lang === "sq" ? SQ_EUROPE_PATH : "/rankings";
export const roadPath = (lang: Lang, slug?: string) => `${lang === "sq" ? SQ_ROADS_PATH : "/road-status"}${slug ? `/${slug}` : ""}`;

export function countryPath(slug: string, lang: Lang) {
  if (lang === "sq") {
    if (slug === "albania") return SQ_ALBANIA_PATH;
    if (slug === "kosovo") return SQ_KOSOVO;
    const country = euCountryBySlug(slug);
    if (country) return sqCountryPath(country);
  }
  return `/fuel-prices/${slug}`;
}
