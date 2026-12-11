import file from "../../../data/v2/regional.json";
import type { RegionalNotice, RegionalMarket, RegionalFuel } from "../../../ingest/v2/regional";
import type { Lang } from "../models/i18n";
import { OFFICIAL, statedLocalTime } from "../models/official";

const notices = file.notices as RegionalNotice[];
export const regionalMarket = (country: string): RegionalMarket | null => country === "Albania" ? "AL" : country === "Kosovo" ? "XK" : null;
export function regionalNotices(market: RegionalMarket, now = Date.now()) {
  const history = notices.filter(row => row.market === market);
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
  return history.sort((a, b) => b.date.localeCompare(a.date) || a.tier.localeCompare(b.tier));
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

export function regionalDate(date: string, lang: Lang) {
  return new Intl.DateTimeFormat(lang === "sq" ? "sq-AL" : "en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(date + "T12:00:00Z"));
}

export function regionalAmount(amount: string, currency: RegionalNotice["currency"], lang: Lang, volume = 1) {
  const [integer, fraction = ""] = amount.split(".");
  const mills = Number(integer) * 1000 + Number(fraction.padEnd(3, "0"));
  const format = new Intl.NumberFormat(lang === "sq" ? "sq-AL" : "en-GB", { minimumFractionDigits: currency === "EUR" ? 2 : 0, maximumFractionDigits: 3 });
  return `${format.format(mills * volume / 1000)} ${currency === "ALL" && lang === "sq" ? "lekë" : currency}`;
}

export function regionalLabel(row: RegionalNotice, lang: Lang) {
  return row.tier === "authority-announcement"
    ? (lang === "sq" ? "Njoftim zyrtar i datuar" : "Dated official announcement")
    : (lang === "sq" ? "Çmim tavan i raportuar" : "Reported retail ceiling");
}

export function regionalDiscoveryLead(market: RegionalMarket, date: string) {
  const lead = file.xkLead as ({ date: string; url: string; revision?: boolean } | null);
  return market === "XK" && lead && (lead.date > date || (lead.date === date && lead.revision)) ? lead : null;
}
