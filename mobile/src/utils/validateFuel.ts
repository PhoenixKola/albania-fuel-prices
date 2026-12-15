import type { CountryPrices, LatestEurope } from "../types/fuel";

const calendarDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;
function validRegional(row: CountryPrices) {
  const n = row.regional_notice;
  if (n === undefined) return true;
  if (!n || !calendarDate(row.source_as_of) || !["authority-announcement", "reported-ceiling"].includes(n.tier) ||
    !((row.country === "Albania" && n.currency === "ALL") || (row.country === "Kosovo" && n.currency === "EUR")) ||
    (n.localStart !== undefined && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(n.localStart)) ||
    (n.through !== undefined && (!calendarDate(n.through) || n.through < row.source_as_of || Date.parse(n.through) - Date.parse(row.source_as_of) > 7 * 86_400_000)) ||
    !n.prices || typeof n.prices !== "object" || Array.isArray(n.prices)) return false;
  const prices = Object.entries(n.prices);
  return prices.length > 0 && prices.every(([fuel, amount]) => ["diesel", "gasoline", "gasoline95", "gas", "lpg"].includes(fuel) && typeof amount === "number" && Number.isFinite(amount) && amount > 0 && amount <= (n.currency === "EUR" ? 10 : 500));
}
export function validFuelPayload(data: unknown): data is LatestEurope {
  if (!data || typeof data !== "object") return false;
  const d = data as LatestEurope;
  const date = (v: unknown) => calendarDate(v) && Date.parse(v) <= Date.now();
  return d.region === "Europe" && d.unit === "EUR_per_liter" && date(d.as_of) && typeof d.source === "string" && typeof d.source_url === "string" && typeof d.fetched_at_utc === "string" && Number.isFinite(Date.parse(d.fetched_at_utc)) && Array.isArray(d.countries) && d.countries.length >= 20 && new Set(d.countries.map(r => r?.country)).size === d.countries.length && d.countries.every(r => r && typeof r.country === "string" && r.country.trim() && [r.gasoline95_eur,r.diesel_eur,r.lpg_eur].every(v => v === null || typeof v === "number" && Number.isFinite(v) && v >= 0.1 && v <= 10) && [r.source,r.source_url].every(v => v === undefined || typeof v === "string") && [r.source_as_of,r.last_observed_at].every(v => v === undefined || date(v)) && (r.provenance === undefined || ["historical-fallback","date-unverified"].includes(r.provenance)) && validRegional(r));
}
