import { EU27 } from "../markets";
import type { CountryPrices } from "../providers/europeTables";
import type { EuWeeklyFile, OfficialFile } from "../v2/contracts";
import type { RegionalNotice } from "../v2/regional";
import type { LatestEurope } from "./legacy";

/**
 * Installed Android apps read data/latest.json and data/trends.json. These are
 * rebuilt from licensed streams only: EU-27 from the Weekly Oil Bulletin, and
 * Albania/Kosovo from their newest dated notice, each row carrying its own date.
 */
export const EU_SOURCE = "European Commission Weekly Oil Bulletin";
export const EU_SOURCE_URL = "https://energy.ec.europa.eu/data-and-analysis/weekly-oil-bulletin_en";
export const FX_URLS = [
  "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/eur.json",
  "https://latest.currency-api.pages.dev/v1/currencies/eur.json",
];

type Fuel = "gasoline95" | "diesel" | "lpg";
type Notice = { date: string; currency: "ALL" | "EUR"; prices: Partial<Record<Fuel, number>>; source: string; url: string };
export type AppTrends = { unit: "EUR_per_liter"; generated_at_utc: string; dates: string[]; countries: Record<string, Partial<Record<Fuel, (number | null)[]>>> };

const NAMES = Object.fromEntries(Object.entries(EU27).map(([name, code]) => [code, name]));
const FUELS: Fuel[] = ["gasoline95", "diesel", "lpg"];
const SLOT: Record<string, Fuel> = { gasoline95: "gasoline95", gasoline: "gasoline95", diesel: "diesel", lpg: "lpg", gas: "lpg" };
const valid = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0.1 && value <= 10;
const round = (value: number) => Math.round(value * 1000) / 1000;

export function parseAllPerEur(body: string): number | null {
  try {
    const rate = Number(JSON.parse(body)?.eur?.all);
    return Number.isFinite(rate) && rate > 60 && rate < 200 ? rate : null;
  } catch {
    return null;
  }
}

function slotPrices(entries: [string, string | undefined][]) {
  const prices: Partial<Record<Fuel, number>> = {};
  for (const [fuel, raw] of entries) {
    const slot = SLOT[fuel];
    const amount = Number(raw);
    if (slot && prices[slot] === undefined && Number.isFinite(amount) && amount > 0) prices[slot] = amount;
  }
  return prices;
}

export function newestNotice(market: "AL" | "XK", regional: RegionalNotice[], official: OfficialFile | null, today: string): Notice | null {
  const rows: Notice[] = regional
    .filter(row => row.market === market && row.date <= today && row.unit === "L")
    .map(row => ({ date: row.date, currency: row.currency, prices: slotPrices(Object.entries(row.prices)), source: row.sources[0]?.publisher ?? market, url: row.document?.url ?? row.sources[0]?.url ?? "" }));
  for (const ceiling of official?.markets[market]?.ceilings ?? []) {
    const currency = market === "AL" ? "ALL" : "EUR";
    const retail = ceiling.prices.filter(price => price.scope === "retail" && price.currency === currency && price.unit === "L");
    if (ceiling.decision_date <= today && retail.length) rows.push({ date: ceiling.decision_date, currency, prices: slotPrices(retail.map(price => [price.fuel, price.amount])), source: ceiling.authority, url: ceiling.source_url });
  }
  return rows.filter(row => Object.keys(row.prices).length).sort((a, b) => b.date.localeCompare(a.date))[0] ?? null;
}

function noticeRow(country: string, notice: Notice | null, allPerEur: number | null): CountryPrices | null {
  if (!notice) return null;
  const rate = notice.currency === "EUR" ? 1 : allPerEur;
  if (!rate) return null;
  const eur = (fuel: Fuel) => { const value = notice.prices[fuel]; return value === undefined ? null : round(value / rate); };
  const row = { country, gasoline95_eur: eur("gasoline95"), diesel_eur: eur("diesel"), lpg_eur: eur("lpg"), source: notice.source, source_url: notice.url, source_as_of: notice.date };
  return FUELS.every(fuel => row[`${fuel}_eur`] === null || valid(row[`${fuel}_eur`])) && FUELS.some(fuel => row[`${fuel}_eur`] !== null) ? row : null;
}

export function composeAppFeed(eu: EuWeeklyFile | null, regional: RegionalNotice[], official: OfficialFile | null, allPerEur: number | null, now: Date): { latest: LatestEurope; trends: AppTrends } | null {
  const weeks = [...(eu?.weeks ?? [])].filter(week => week.as_of <= now.toISOString().slice(0, 10)).sort((a, b) => a.as_of.localeCompare(b.as_of));
  const latestWeek = weeks.at(-1);
  if (!latestWeek || Object.keys(latestWeek.countries).filter(code => NAMES[code]).length < 20) return null;
  const countries: CountryPrices[] = Object.entries(latestWeek.countries).flatMap(([code, fuels]) => NAMES[code] ? [{
    country: NAMES[code],
    gasoline95_eur: valid(fuels.gasoline95) ? fuels.gasoline95 : null,
    diesel_eur: valid(fuels.diesel) ? fuels.diesel : null,
    lpg_eur: valid(fuels.lpg) ? fuels.lpg : null,
  }] : []);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Tirane", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  for (const [market, name] of [["AL", "Albania"], ["XK", "Kosovo"]] as const) {
    const row = noticeRow(name, newestNotice(market, regional, official, today), allPerEur);
    if (row) countries.push(row);
  }
  countries.sort((a, b) => a.country.localeCompare(b.country));
  const latest: LatestEurope = { region: "Europe", as_of: latestWeek.as_of, source: EU_SOURCE, source_url: EU_SOURCE_URL, fetched_at_utc: now.toISOString(), unit: "EUR_per_liter", countries };
  const trendCountries: AppTrends["countries"] = {};
  for (const code of Object.keys(NAMES)) {
    const series = Object.fromEntries(FUELS.map(fuel => [fuel, weeks.map(week => { const value = week.countries[code]?.[fuel]; return valid(value) ? value : null; })]).filter(([, values]) => (values as (number | null)[]).some(value => value !== null)));
    if (Object.keys(series).length) trendCountries[NAMES[code]] = series;
  }
  return { latest, trends: { unit: "EUR_per_liter", generated_at_utc: now.toISOString(), dates: weeks.map(week => week.as_of), countries: trendCountries } };
}

/** Same data as the stored feed apart from generation timestamps. */
export function sameFeed(previous: { latest: unknown; trends: unknown } | null, next: { latest: LatestEurope; trends: AppTrends }) {
  if (!previous) return false;
  const strip = (value: unknown) => JSON.stringify(value, (key, inner) => key === "fetched_at_utc" || key === "generated_at_utc" ? undefined : inner);
  return strip(previous.latest) === strip(next.latest) && strip(previous.trends) === strip(next.trends);
}
