import type { CountryPrices, FuelType, LatestEurope } from "./fuel";
import type { Trends } from "./trends";

export const EU_REFERENCE_SOURCE = "European Commission Weekly Oil Bulletin";
export const EU_REFERENCE_URL = "https://energy.ec.europa.eu/data-and-analysis/weekly-oil-bulletin_en";
export const EU_REFERENCE_LICENSE = "https://creativecommons.org/licenses/by/4.0/";
/** Weekly publication: an accepted week older than this is shown as delayed. */
export const EU_REFERENCE_STALE_DAYS = 10;

/** The Commission can skip bulletins around Christmas and New Year; a gap then is expected, not a fault. */
export function holidayBulletinNote(lang: "en" | "sq", now = new Date()): string {
  const day = (now.getUTCMonth() + 1) * 100 + now.getUTCDate();
  if (day > 114 && day < 1220) return "";
  return lang === "sq" ? "Rreth Krishtlindjeve dhe Vitit të Ri Komisioni mund të kapërcejë ndonjë javë." : "The Commission may skip a week around Christmas and New Year.";
}

/** Display identities used across the site for the bulletin's ISO codes. */
export const EU27_NAMES: Record<string, string> = {
  AT: "Austria", BE: "Belgium", BG: "Bulgaria", HR: "Croatia", CY: "Cyprus", CZ: "Czechia", DK: "Denmark",
  EE: "Estonia", FI: "Finland", FR: "France", DE: "Germany", GR: "Greece", HU: "Hungary", IE: "Ireland",
  IT: "Italy", LV: "Latvia", LT: "Lithuania", LU: "Luxembourg", MT: "Malta", NL: "Netherlands", PL: "Poland",
  PT: "Portugal", RO: "Romania", SK: "Slovakia", SI: "Slovenia", ES: "Spain", SE: "Sweden",
};
const EU_NAME_SET = new Set(Object.values(EU27_NAMES));
export const isEuReferenceMarket = (country: string) => EU_NAME_SET.has(country);

type Week = { as_of: string; countries: Record<string, Partial<Record<FuelType, number>>> };
export type EuWeeklyFile = { schema: string; category: string; source_id: string; methodology?: string; weeks: Week[] };

const DAY = 86_400_000;
const FUELS: FuelType[] = ["gasoline95", "diesel", "lpg"];

const mondayTime = (date: unknown) => {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return NaN;
  const time = Date.parse(`${date}T00:00:00Z`);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === date && new Date(time).getUTCDay() === 1 ? time : NaN;
};
const price = (value: unknown) => typeof value === "number" && Number.isFinite(value) && value >= 0.1 && value <= 5 ? value : null;

/** Validated weeks, newest first, never dated after `now`. Anything malformed is dropped, not repaired. */
export function acceptedWeeks(file: EuWeeklyFile | null | undefined, now = new Date()): Week[] {
  if (!file || file.schema !== "karburanti.eu-weekly.v1" || file.category !== "national-reference" || file.source_id !== "eu-weekly-oil-bulletin" || !Array.isArray(file.weeks)) return [];
  const seen = new Set<string>();
  return file.weeks
    .filter((w) => w && mondayTime(w.as_of) <= now.getTime() && w.countries && typeof w.countries === "object" && !seen.has(w.as_of) && seen.add(w.as_of))
    .map((w) => ({
      as_of: w.as_of,
      countries: Object.fromEntries(Object.entries(w.countries)
        .filter(([code]) => code in EU27_NAMES)
        .map(([code, fuels]) => [code, Object.fromEntries(FUELS.flatMap((f) => price(fuels?.[f]) === null ? [] : [[f, fuels[f]]]))])),
    }))
    .sort((a, b) => b.as_of.localeCompare(a.as_of));
}

export type ReferenceInfo = {
  asOf: string | null;
  weeks: number;
  firstWeek: string | null;
  ageDays: number | null;
  stale: boolean;
  euMarkets: number;
};

export function referenceInfo(file: EuWeeklyFile | null | undefined, now = new Date()): ReferenceInfo {
  const weeks = acceptedWeeks(file, now);
  const latest = weeks[0];
  const ageDays = latest ? Math.floor((now.getTime() - mondayTime(latest.as_of)) / DAY) : null;
  return {
    asOf: latest?.as_of ?? null,
    weeks: weeks.length,
    firstWeek: weeks.at(-1)?.as_of ?? null,
    ageDays,
    stale: ageDays === null || ageDays > EU_REFERENCE_STALE_DAYS,
    euMarkets: latest ? Object.values(latest.countries).filter((f) => Object.keys(f).length).length : 0,
  };
}

/**
 * The website's national-reference table. EU-27 rows come from the newest
 * accepted Commission week, each carrying that week as its own price date.
 * Every other market keeps its identity (routes, favourites, selection) but
 * has no price: the earlier aggregator values are not licensed for reuse, and
 * nothing else is substituted for them.
 */
export function resolveWebReference(identities: Array<{ country: string }>, file: EuWeeklyFile | null | undefined, now = new Date()): LatestEurope {
  const latest = acceptedWeeks(file, now)[0];
  const rows = new Map<string, CountryPrices>();
  for (const [code, name] of Object.entries(EU27_NAMES)) {
    const fuels = latest?.countries[code];
    if (!latest || !fuels || !Object.keys(fuels).length) {
      rows.set(name, { country: name, gasoline95_eur: null, diesel_eur: null, lpg_eur: null, provenance: "unavailable" });
      continue;
    }
    rows.set(name, {
      country: name,
      gasoline95_eur: fuels.gasoline95 ?? null,
      diesel_eur: fuels.diesel ?? null,
      lpg_eur: fuels.lpg ?? null,
      source: EU_REFERENCE_SOURCE,
      source_url: EU_REFERENCE_URL,
      source_as_of: latest.as_of,
    });
  }
  for (const { country } of identities) {
    if (typeof country !== "string" || !country.trim() || rows.has(country)) continue;
    rows.set(country, { country, gasoline95_eur: null, diesel_eur: null, lpg_eur: null, provenance: "unavailable" });
  }
  return {
    region: "Europe",
    as_of: latest?.as_of ?? "",
    source: EU_REFERENCE_SOURCE,
    source_url: EU_REFERENCE_URL,
    // The bulletin states a collection Monday, not a publication instant.
    fetched_at_utc: latest ? `${latest.as_of}T00:00:00.000Z` : "",
    unit: "EUR_per_liter",
    countries: [...rows.values()].sort((a, b) => a.country.localeCompare(b.country)),
  };
}

/** Weekly Commission points in the existing trend shape; no daily points are synthesised. */
export function weeklyTrends(file: EuWeeklyFile | null | undefined, now = new Date()): Trends | null {
  const weeks = acceptedWeeks(file, now).reverse();
  if (weeks.length < 2) return null;
  const countries: Trends["countries"] = {};
  for (const [code, name] of Object.entries(EU27_NAMES)) {
    const series = { gasoline95: [] as Array<number | null>, diesel: [] as Array<number | null>, lpg: [] as Array<number | null> };
    for (const w of weeks) for (const f of FUELS) series[f].push(w.countries[code]?.[f] ?? null);
    if (FUELS.some((f) => series[f].some((v) => v !== null))) countries[name] = series;
  }
  return { unit: "EUR_per_liter", generated_at_utc: `${weeks.at(-1)!.as_of}T00:00:00.000Z`, dates: weeks.map((w) => w.as_of), countries };
}

/** Change against the newest accepted week at least `days` calendar days older, with its baseline date. */
export function referenceChange(file: EuWeeklyFile | null | undefined, country: string, fuel: FuelType, days: number, now = new Date()) {
  const code = Object.entries(EU27_NAMES).find(([, name]) => name === country)?.[0];
  const weeks = acceptedWeeks(file, now);
  const latest = weeks[0];
  const current = code ? latest?.countries[code]?.[fuel] : undefined;
  if (!latest || current === undefined) return null;
  const target = mondayTime(latest.as_of) - days * DAY;
  const base = weeks.find((w) => mondayTime(w.as_of) <= target);
  const earlier = base?.countries[code!]?.[fuel];
  if (!base || earlier === undefined || mondayTime(base.as_of) < target - 7 * DAY) return { current, asOf: latest.as_of, baseline: null, change: null, pct: null };
  return { current, asOf: latest.as_of, baseline: base.as_of, change: Math.round((current - earlier) * 1000) / 1000, pct: Math.round(((current - earlier) / earlier) * 1000) / 10 };
}
