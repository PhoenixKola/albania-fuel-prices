import { canonicalEurope } from "../decision";
import { buildTrends, type TrendsFile } from "../trends";
import type { CountryPrices } from "../providers/europeTables";
import { validSourceDate } from "../sourceDate";

export type LatestEurope = {
  region: "Europe";
  as_of: string;
  source: string;
  source_url: string;
  fetched_at_utc: string;
  unit: "EUR_per_liter";
  countries: CountryPrices[];
};

export type HistoryEurope = {
  region: "Europe";
  unit: "EUR_per_liter";
  market_observations?: Array<{ as_of: string; source: string; countries: CountryPrices[] }>;
  series: Array<{ as_of: string; source: string; countries: CountryPrices[] }>;
};

export type EuropeTable = { source: string; url: string; as_of: string; countries: CountryPrices[] };

const same = (a: string, b: string) => a.replace(/\s+/g, " ").trim().toLowerCase() === b.replace(/\s+/g, " ").trim().toLowerCase();

export function upsertCountry(countries: CountryPrices[], country: CountryPrices): CountryPrices[] {
  return countries.filter((item) => !same(item.country, country.country)).concat(country).sort((a, b) => a.country.localeCompare(b.country));
}

/** Newest real reading for a market, labelled with its observation date, never a current claim. */
export function getLastCountryFromHistory(history: HistoryEurope, countryName: string): CountryPrices | null {
  const newestFirst = [...history.series, ...(history.market_observations ?? [])].sort((a, b) => b.as_of.localeCompare(a.as_of));
  for (const point of newestFirst) {
    const found = point.countries.find((country) => same(country.country, countryName) && !country.provenance);
    if (!found) continue;
    return { country: countryName, gasoline95_eur: found.gasoline95_eur, diesel_eur: found.diesel_eur, lpg_eur: found.lpg_eur, last_observed_at: found.source_as_of ?? point.as_of, provenance: "historical-fallback" };
  }
  return null;
}

export function validateHistory(parsed: unknown): HistoryEurope {
  const h = parsed as HistoryEurope;
  // Fail hard on a corrupt history file: silently starting from an empty
  // series would permanently discard months of accumulated price data.
  if (!h || h.region !== "Europe" || h.unit !== "EUR_per_liter" || !Array.isArray(h.series) || !h.series.length ||
      h.series.some((point) => !validSourceDate(point.as_of) || typeof point.source !== "string" || !Array.isArray(point.countries))) {
    throw new Error("data/history.json exists but has no valid series — refusing to overwrite it.");
  }
  for (const point of h.series) canonicalEurope(point.countries);
  if (h.market_observations !== undefined && (!Array.isArray(h.market_observations) || h.market_observations.some((p) => !validSourceDate(p.as_of) || !Array.isArray(p.countries) || p.countries.some((c) => c.country !== "Kosovo" || !validSourceDate(c.source_as_of ?? ""))))) {
    throw new Error("Corrupt independently dated market history");
  }
  return h;
}

/**
 * Builds the next legacy files from independent stream results. A Europe
 * outage keeps the accepted table; a Kosovo reading advances on its own date.
 * Markets the new provider no longer lists are carried forward as labelled
 * historical values, so installed clients never lose a row silently.
 */
export function composeLegacy(
  previous: LatestEurope | undefined,
  history: HistoryEurope,
  europe: EuropeTable | null,
  kosovoFetched: CountryPrices | null,
  now: Date,
): { latest: LatestEurope; history: HistoryEurope; trends: TrendsFile; changed: boolean; notes: string[] } | null {
  const notes: string[] = [];
  if (!europe && !previous) return null;
  const nextHistory: HistoryEurope = { ...history, series: [...history.series], ...(history.market_observations ? { market_observations: [...history.market_observations] } : {}) };

  let countries: CountryPrices[];
  let header: Omit<LatestEurope, "countries">;
  if (europe) {
    countries = europe.countries.filter((row) => !same(row.country, "Kosovo"));
    for (const old of previous?.countries ?? []) {
      if (same(old.country, "Kosovo") || countries.some((row) => same(row.country, old.country))) continue;
      const carried = old.provenance ? old : getLastCountryFromHistory(history, old.country);
      if (carried) { countries = upsertCountry(countries, carried); notes.push(`${old.country} not listed by ${europe.source}; kept as historical value from ${carried.last_observed_at}.`); }
    }
    header = { region: "Europe", as_of: europe.as_of, source: europe.source, source_url: europe.url, fetched_at_utc: now.toISOString(), unit: "EUR_per_liter" };
    nextHistory.series = nextHistory.series.filter((point) => point.as_of !== europe.as_of);
    // Carried-forward rows are not new observations.
    nextHistory.series.push({ as_of: europe.as_of, source: europe.source, countries: countries.filter((row) => !row.provenance) });
    nextHistory.series.sort((a, b) => a.as_of.localeCompare(b.as_of));
  } else {
    const { countries: rows, ...rest } = previous!;
    countries = rows.filter((row) => !same(row.country, "Kosovo"));
    header = rest;
  }

  const accepted = previous?.countries.find((row) => same(row.country, "Kosovo"));
  const acceptedDate = accepted?.source_as_of ?? null;
  let kosovo: CountryPrices | null;
  let kosovoAdvanced = false;
  if (kosovoFetched?.source_as_of && validSourceDate(kosovoFetched.source_as_of, now) && kosovoFetched.source_as_of > (acceptedDate ?? accepted?.last_observed_at ?? "0000-00-00")) {
    kosovo = kosovoFetched;
    kosovoAdvanced = true;
    nextHistory.market_observations = [...(nextHistory.market_observations ?? []).filter((p) => p.as_of !== kosovoFetched.source_as_of), { as_of: kosovoFetched.source_as_of, source: kosovoFetched.source!, countries: [kosovoFetched] }];
  } else {
    kosovo = accepted ?? getLastCountryFromHistory(history, "Kosovo");
  }
  if (kosovo) countries = upsertCountry(countries, kosovo);

  const latest: LatestEurope = { ...header, countries: [...countries].sort((a, b) => a.country.localeCompare(b.country)) };
  canonicalEurope(latest.countries);
  const changed = !!europe || kosovoAdvanced;
  return { latest, history: nextHistory, trends: buildTrends(nextHistory), changed, notes };
}
