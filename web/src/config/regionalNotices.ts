import { closedAlbaniaNotice } from "../../../shared/albaniaBoard";
import file from "../../../data/v2/regional.json";
import type { RegionalNotice, RegionalMarket, RegionalFuel, RegionalLead } from "../../../ingest/v2/regional";
import type { FuelType } from "../models/fuel";
import type { Lang } from "../models/i18n";
import { formatDate, formatNumber } from "../utils/localeFormat";
import { OFFICIAL, statedLocalTime } from "../models/official";

const notices = file.notices as RegionalNotice[];
const leads = file as { alLead?: RegionalLead | null; xkLead: RegionalLead | null };
const localDay = (now: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Tirane", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(now));
export const regionalMarket = (country: string): RegionalMarket | null => country === "Albania" ? "AL" : country === "Kosovo" ? "XK" : null;
export function regionalNotices(market: RegionalMarket, now = Date.now()) {
  const today = localDay(now);
  const clock = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Tirane", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now);
  const history = notices.filter(row => row.market === market &&
    (row.date < today || (row.date === today && (!row.time || row.time <= clock))));
  for (const decision of OFFICIAL?.markets[market]?.ceilings ?? []) {
    if (Date.parse(decision.effective_from) > now) continue;
    const prices = decision.prices.filter(price => price.scope === "retail" && price.currency === (market === "AL" ? "ALL" : "EUR"));
    if (!prices.length) continue;
    const start = statedLocalTime(decision.effective_from);
    history.push({
      market, date: decision.decision_date, tier: "authority-announcement", daily: false, scope: "retail",
      currency: market === "AL" ? "ALL" : "EUR", unit: "L", reviewedOn: decision.decision_date,
      ...(start.date === decision.decision_date && start.time ? { time: start.time } : {}),
      prices: Object.fromEntries(prices.map(price => [price.fuel, price.amount])),
      sources: [{ publisher: regionalAuthority[market].name, url: decision.source_url }],
    });
  }
  return history.sort((a, b) => b.date.localeCompare(a.date) || a.tier.localeCompare(b.tier) || (b.time ?? "").localeCompare(a.time ?? ""));
}
export const regionalUpdate = (market: RegionalMarket) => regionalNotices(market)[0]?.date;
export const regionalAuthority = {
  AL: { name: "Dogana Shqiptare", url: "https://www.dogana.gov.al/c/172/njoftime" },
  XK: { name: "MINTI", url: "https://minti.rks-gov.net/lajme/" },
};
export const regionalNames: Record<RegionalFuel, [string, string]> = {
  diesel: ["Diesel", "Naftë"],
  gasoline: ["Petrol (grade unspecified)", "Benzinë (pa oktan të përcaktuar)"],
  gasoline95: ["Petrol 95", "Benzinë 95"],
  lpg: ["Autogas (LPG)", "Gaz për automjete (LPG)"],
  gas: ["Gas (type unspecified)", "Gaz (pa lloj të përcaktuar)"],
};



export type ResolvedRegionalPrice = {
  market: RegionalMarket;
  notice: RegionalNotice;
  fuel: RegionalFuel;
  amount: number;
  eur: number;
  /** The notice has lapsed: show it as an editable, dated starting value, never as a current price. */
  lastKnown: boolean;
};

/** How long a lapsed notice may still pre-fill a calculator, in days after its last stated date. */
const LAST_KNOWN_DAYS: Record<RegionalMarket, number> = { AL: 90, XK: 3 };

/** The one rule every calculator shares for which regional notice it may start from. */
export function calculatorNotice(market: RegionalMarket, now = Date.now()): { notice: RegionalNotice; lastKnown: boolean } | null {
  const notice = regionalNotices(market, now)[0];
  if (!notice) return null;
  const lastKnown = regionalNoticeExpired(notice, now);
  const age = (Date.parse(localDay(now)) - Date.parse(notice.through ?? notice.date)) / 86_400_000;
  return lastKnown && age > LAST_KNOWN_DAYS[market] ? null : { notice, lastKnown };
}

/**
 * Home and travel calculators can use dated regional notices for Albania/Kosovo
 * when no licensed EU national reference exists. The returned EUR value is only
 * for arithmetic; UI should still present the local published amount when useful.
 */
export function resolveRegionalPrice(country: string, fuel: FuelType, allPerEur: number | null, now = Date.now()): ResolvedRegionalPrice | null {
  const market = regionalMarket(country);
  if (!market) return null;
  const usable = calculatorNotice(market, now);
  if (!usable) return null;
  const { notice, lastKnown } = usable;
  const regionalFuel = regionalFuelForSlot(notice, fuel);
  const raw = regionalFuel ? notice.prices[regionalFuel] : undefined;
  if (!regionalFuel || raw === undefined) return null;
  const amount = Number(raw);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  if (notice.currency === "EUR") return { market, notice, fuel: regionalFuel, amount, eur: amount, lastKnown };
  if (notice.currency === "ALL" && allPerEur != null && Number.isFinite(allPerEur) && allPerEur > 0) {
    return { market, notice, fuel: regionalFuel, amount, eur: amount / allPerEur, lastKnown };
  }
  return null;
}

export function noticeAnswer(name: string, lang: "en" | "sq", now = Date.now()) {
  const market = regionalMarket(name);
  const row = market && regionalNotices(market, now)[0];
  if (!row?.prices.diesel) return null;
  const amount = regionalAmount(row.prices.diesel, row.currency, lang);
  const fuel = lang === "sq" ? "Naftë" : "Diesel";
  return `${fuel} · ${amount}/L. ${regionalLabel(row, lang)} · ${regionalDateRange(row, lang)}. ${regionalScope(row, lang)}`;
}

export function regionalDate(date: string, lang: Lang) {
  return formatDate(date, lang);
}

export function regionalDateRange(row: Pick<RegionalNotice, "date" | "through">, lang: Lang) {
  return row.through ? `${regionalDate(row.date, lang)} – ${regionalDate(row.through, lang)}` : regionalDate(row.date, lang);
}

/** A press report of free-market pump prices is treated as current for two weeks. */
const PUMP_REPORT_DAYS = 14;
export const regionalNoticeExpired = (row: RegionalNotice, now = Date.now()) => (row.market === "AL" && closedAlbaniaNotice(row.date, localDay(now)))
  || (row.tier === "reported-pump" && (Date.parse(localDay(now)) - Date.parse(row.date)) / 86_400_000 > PUMP_REPORT_DAYS)
  || (row.daily && (row.through ?? row.date) < localDay(now));

export function regionalAmount(amount: string, currency: RegionalNotice["currency"], lang: Lang, volume = 1) {
  const [integer, fraction = ""] = amount.split(".");
  const mills = Number(integer) * 1000 + Number(fraction.padEnd(3, "0"));
  return `${formatNumber(mills * volume / 1000, lang, { min: currency === "EUR" ? 2 : 0, max: 3 })} ${currency === "ALL" && lang === "sq" ? "lekë" : currency}`;
}

export function regionalLabel(row: RegionalNotice, lang: Lang) {
  if (row.tier === "reported-pump") return lang === "sq" ? "Çmim i raportuar në pompë" : "Reported pump price";
  return row.tier === "authority-announcement"
    ? (lang === "sq" ? "Njoftim zyrtar i datuar" : "Dated official announcement")
    : (lang === "sq" ? "Çmim tavan i raportuar" : "Reported retail ceiling");
}

export function regionalDiscoveryLead(market: RegionalMarket, row?: RegionalNotice) {
  const lead = market === "AL" ? leads.alLead : leads.xkLead;
  return lead && (!row || lead.date > row.date || (lead.date === row.date && (lead.revision || (lead.through ?? lead.date) > (row.through ?? row.date)))) ? lead : null;
}

/** A UI slot is not a claim about the grade or type of the published fuel. */
export function regionalFuelForSlot(row: RegionalNotice | undefined, fuel: FuelType): RegionalFuel | undefined {
  if (!row) return undefined;
  if (row.prices[fuel] !== undefined) return fuel;
  if (fuel === "gasoline95" && row.prices.gasoline !== undefined) return "gasoline";
  if (fuel === "lpg" && row.prices.gas !== undefined) return "gas";
  return undefined;
}

/** Compare only actual dated readings of the same fuel, scope, currency and evidence tier. */
export function regionalHistory(rows: RegionalNotice[], fuel: FuelType) {
  const latest = rows[0];
  const key = regionalFuelForSlot(latest, fuel);
  if (!latest || !key) return [];
  const byDate = new Map<string, number>();
  for (const row of rows) {
    const amount = row.prices[key];
    if (row.market !== latest.market || row.currency !== latest.currency || row.scope !== latest.scope || row.tier !== latest.tier || row.daily !== latest.daily || amount === undefined || byDate.has(row.date)) continue;
    const value = Number(amount);
    if (Number.isFinite(value) && value > 0) byDate.set(row.date, value);
  }
  return [...byDate].sort(([a], [b]) => a.localeCompare(b)).map(([date, value]) => ({ date, value }));
}

export function regionalScope(row: RegionalNotice, lang: Lang) {
  if (row.tier === "reported-pump") return lang === "sq"
    ? "Çmime të raportuara nga media për këtë datë. Pas mbylljes së Bordit, çmimet ndryshojnë sipas pikës."
    : "Prices reported by the press for this date. Since the price board closed, prices vary by station.";
  if (row.market === "AL" && closedAlbaniaNotice(row.date, localDay(Date.now()))) return lang === "sq"
    ? "Bordi u mbyll më 18 dhjetor 2026. Këto janë çmime tavan historike. Kontrollo çmimin në pompë." + (row.tier === "reported-ceiling" ? " Teksti zyrtar nuk është verifikuar." : "")
    : "The price board closed on 18 December 2026. These are historical ceilings. Check the actual pump price." + (row.tier === "reported-ceiling" ? " Official text not independently verified." : "");
  if (row.through) return lang === "sq" ? "Vetëm për periudhën e shënuar. Çmimet në pompë mund të ndryshojnë." : "For the stated date range only. Pump prices may differ.";
  if (lang === "sq") return `${row.daily ? "Vetëm për datën e shënuar." : "Vlefshmëria aktuale nuk është konfirmuar."} ${row.tier === "reported-ceiling" ? "Teksti zyrtar nuk është verifikuar. " : ""}Çmimet në pompë mund të ndryshojnë.`;
  return `${row.daily ? "For the stated date only." : "Current validity unconfirmed."} ${row.tier === "reported-ceiling" ? "Official text not independently verified. " : ""}Pump prices may differ.`;
}
