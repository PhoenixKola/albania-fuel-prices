import type { MobileFuelNotice } from "../../shared/mobileFuelNotice";

import * as cheerio from "cheerio";
import { parseDateFromText, validSourceDate } from "../sourceDate";
import { LEGACY_MARKETS } from "../markets";

export type CountryPrices = {
  country: string;
  gasoline95_eur: number | null;
  diesel_eur: number | null;
  lpg_eur: number | null;
  /** Optional provenance for a market supplied outside the main Europe table. */
  source?: string;
  source_url?: string;
  source_as_of?: string;
  last_observed_at?: string;
  provenance?: "historical-fallback" | "date-unverified";
  regional_notice?: MobileFuelNotice;
};

export const KOSOVO_FUELO_URL = "https://gr.fuelo.net/world/country/27?lang=en";

function toNum(v: string) {
  const s = String(v).trim().replace(/^€\s*/, "");
  if (!s || s === "-" || s.toLowerCase() === "n/a") return null;
  if (!/^\d+(?:[.,]\d+)?$/.test(s)) return null;
  const n = Number(s.replace(",", "."));
  return Number.isFinite(n) && n >= 0.1 && n <= 10 ? n : null;
}

function normalizeCountry(s: string) {
  return s.replace(/\s+/g, " ").trim();
}

function uniqueSourceCountries(rows: CountryPrices[]): CountryPrices[] {
  const unique = new Map<string, CountryPrices>();
  for (const row of rows) {
    const key = row.country.toLocaleLowerCase("en");
    const previous = unique.get(key);
    if (previous && (["gasoline95_eur", "diesel_eur", "lpg_eur"] as const).some((fuel) => previous[fuel] !== row[fuel])) {
      throw new Error(`Conflicting source rows for ${row.country}`);
    }
    unique.set(key, previous ?? row);
  }
  return [...unique.values()].sort((a, b) => a.country.localeCompare(b.country));
}

function headingDate($: cheerio.CheerioAPI, label: string) {
  const headings = $("h1,h2,h3,h4,h5,h6").toArray().map((el) => $(el).text().replace(/\s+/g, " ").trim()).filter(Boolean);
  const dates = headings.map((text) => parseDateFromText(text)).filter((date): date is string => !!date);
  const as_of = [...new Set(dates)].length === 1 ? dates[0] : null;
  if (!as_of) throw new Error(`${label} publication date is missing or invalid`);
  return as_of;
}

export function parseCargopediaEurope(html: string) {
  const $ = cheerio.load(html);
  const as_of = headingDate($, "Cargopedia");
  const countries: CountryPrices[] = [];
  $("tr").each((_, el) => {
    const cells = $(el).find("th,td").toArray().map((cell) => $(cell).text().trim());
    const line = (cells.length ? cells.join(" ") : $(el).text()).replace(/\s+/g, " ").trim();
    const m = line.match(/^(.+?)\s+([0-9]+(?:[.,][0-9]+)?|-)\s+([0-9]+(?:[.,][0-9]+)?|-)\s+([0-9]+(?:[.,][0-9]+)?|-)\s*$/i);
    if (!m) return;
    const country = normalizeCountry(m[1]);
    if (!country || country.length < 2) return;
    countries.push({ country, gasoline95_eur: toNum(m[2]), diesel_eur: toNum(m[3]), lpg_eur: toNum(m[4]) });
  });
  if (!countries.length) throw new Error("Could not parse Europe table from cargopedia");
  return { as_of, countries: uniqueSourceCountries(countries) };
}

/**
 * tolls.eu publishes a div-based table. Rows are identified by the ISO code
 * in each row's checkbox; only markets already in the legacy feed are kept so
 * that a provider change cannot add or rename countries for installed clients.
 * Kosovo is excluded: its reference comes from a separately dated stream.
 */
export function parseTollsEurope(html: string) {
  const $ = cheerio.load(html);
  const as_of = headingDate($, "Tolls");
  const countries: CountryPrices[] = [];
  $(".fuel-prices .tr").not(".heading").each((_, el) => {
    const code = $(el).find('input[name="country"]').attr("value")?.trim().toUpperCase();
    const name = code ? LEGACY_MARKETS[code] : undefined;
    if (!code || !name || code === "XK") return;
    const price = (fuel: string) => {
      const cell = $(el).find(".td").filter((__, td) => ($(td).attr("title") ?? "").trim().endsWith(`: ${fuel}`)).first();
      if (!cell.length) return null;
      const euro = cell.clone().children().remove().end().text().replace(/\s+/g, " ").trim().match(/^€\s*([0-9]+(?:[.,][0-9]+)?)$/);
      return euro ? toNum(euro[1]) : null;
    };
    countries.push({ country: name, gasoline95_eur: price("Gasoline"), diesel_eur: price("Diesel"), lpg_eur: price("LPG") });
  });
  if (!countries.length) throw new Error("Could not parse Europe table from tolls.eu");
  return { as_of, countries: uniqueSourceCountries(countries) };
}

function positivePrice(value: string) {
  const parsed = toNum(value);
  return parsed != null && parsed > 0 ? parsed : null;
}

/** Newest dated Kosovo row with at least one real price; zero placeholder rows are ignored. */
export function parseKosovoFromFuelo(html: string): CountryPrices | null {
  const $ = cheerio.load(html);
  const candidates: CountryPrices[] = [];
  $("tr").each((_, el) => {
    const cells = $(el).find("td,th").map((__, cell) => $(cell).text().replace(/\s+/g, " ").trim()).get();
    if (cells.length < 3 || !/^\d{1,2}\.\d{1,2}\.\d{4}$/.test(cells[0])) return;
    const [day, month, year] = cells[0].split(".");
    const sourceDate = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
    if (!validSourceDate(sourceDate)) return;
    const clean = (v: string | undefined) => positivePrice((v ?? "").replace(/\s*€$/, ""));
    const candidate: CountryPrices = {
      country: "Kosovo",
      gasoline95_eur: clean(cells[1]),
      diesel_eur: clean(cells[2]),
      lpg_eur: clean(cells[3]),
      source: "fuelo.net",
      source_url: KOSOVO_FUELO_URL,
      source_as_of: sourceDate,
    };
    if (candidate.gasoline95_eur != null || candidate.diesel_eur != null || candidate.lpg_eur != null) candidates.push(candidate);
  });
  return candidates.sort((a, b) => (a.source_as_of ?? "").localeCompare(b.source_as_of ?? "")).at(-1) ?? null;
}
