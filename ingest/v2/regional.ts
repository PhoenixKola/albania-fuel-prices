export type RegionalMarket = "AL" | "XK";
export type RegionalFuel = "diesel" | "gasoline" | "gasoline95" | "lpg" | "gas";
export type RegionalNotice = {
  market: RegionalMarket;
  date: string;
  tier: "authority-announcement" | "reported-ceiling";
  time?: string;
  daily: boolean;
  scope: "retail" | "station-announcement";
  currency: "ALL" | "EUR";
  unit: "L";
  prices: Partial<Record<RegionalFuel, string>>;
  sources: { publisher: string; url: string }[];
  reviewedOn: string;
  document?: { url: string; sha256: string };
};

const publishers = {
  "www.dogana.gov.al": "Albanian Customs",
  "financa.gov.al": "Ministria e Financave",
  "qbz.gov.al": "Fletorja Zyrtare",
  "minti.rks-gov.net": "MINTI",
  "shqiptarja.com": "Shqiptarja.com",
  "kohajone.com": "Koha Jonë",
  "www.dukagjini.com": "Dukagjini",
  "zeri.info": "Zëri",
} as const;
const authorityHosts = { AL: ["www.dogana.gov.al", "financa.gov.al", "qbz.gov.al"], XK: ["minti.rks-gov.net"] };
const reportHosts = { AL: ["shqiptarja.com", "kohajone.com"], XK: ["www.dukagjini.com", "zeri.info"] };
const validDate = (date: string) => /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date;

export function validateRegional(input: unknown, today: string) {
  if (!Array.isArray(input) || input.length > 60) throw new Error("Invalid regional records");
  const seen = new Set<string>();
  const rows = input as RegionalNotice[];
  for (const row of rows) {
    if (!row || (row.market !== "AL" && row.market !== "XK") || !validDate(row.date) ||
      !validDate(row.reviewedOn) || row.reviewedOn < row.date || row.reviewedOn > today ||
      !["authority-announcement", "reported-ceiling"].includes(row.tier) ||
      row.daily !== (row.market === "XK") ||
      row.currency !== (row.market === "AL" ? "ALL" : "EUR") ||
      row.unit !== "L" || (row.time !== undefined && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(row.time)) ||
      (row.scope !== "retail" && !(row.scope === "station-announcement" && row.tier === "authority-announcement" && row.market === "XK"))) throw new Error("Invalid regional notice");
    const prices = Object.entries(row.prices ?? {});
    if (!prices.length || prices.some(([fuel, amount]) => !["diesel", "gasoline", "gasoline95", "lpg", "gas"].includes(fuel) || typeof amount !== "string"
      || !/^(?:0|[1-9]\d{0,2})(?:\.\d{1,3})?$/.test(amount) ||
      !(row.market === "AL" ? Number(amount) >= 25 && Number(amount) <= 500 : Number(amount) >= 0.1 && Number(amount) <= 5))) throw new Error("Invalid regional amount or fuel");
    const allowed = row.tier === "authority-announcement" ? authorityHosts[row.market] : reportHosts[row.market];
    const sources = new Set(row.sources.map(source => {
      const url = new URL(source.url);
      if (url.protocol !== "https:" || url.username || url.password || url.port || !allowed.includes(url.hostname)
        || url.pathname === "/" || publishers[url.hostname as keyof typeof publishers] !== source.publisher) throw new Error("Unapproved regional evidence");
      return url.hostname;
    }));
    if (sources.size !== row.sources.length || sources.size < (row.tier === "reported-ceiling" ? 2 : 1)) throw new Error("Insufficient independent regional sources");
    if (row.document && (row.market !== "XK" || row.tier !== "authority-announcement" ||
      !/^https:\/\/minti\.rks-gov\.net\/wp-content\/uploads\/\d{4}\/\d{2}\/[a-z0-9_.-]+\.(?:jpg|png)$/i.test(row.document.url) ||
      !/^[a-f0-9]{64}$/i.test(row.document.sha256))) throw new Error("Invalid official image evidence");
    for (const [fuel] of prices) {
      const key = `${row.market}/${row.date}/${row.tier}/${row.scope}/${fuel}`;
      if (seen.has(key)) throw new Error("Conflicting or duplicate regional reading");
      seen.add(key);
    }
  }
  return [...rows].sort((a, b) => b.date.localeCompare(a.date) || a.market.localeCompare(b.market));
}

export function mintiDailyLinks(html: string) {
  const links = new Map<string, { url: string; date: string }>();
  for (const [, href] of html.matchAll(/(?:href=["']|<loc>)(https:\/\/minti\.rks-gov\.net\/(?:sr\/|en\/)?news\/[^"'<>\s]+?)(?=["'<])/gi)) {
    const m = href.match(/\/(?:cmimet-e-derivateve-te-naftes|cene-naftnih-derivata|prices-of-petroleum-products)[a-z-]*-(\d\d)-(\d\d)-(\d{4})\/?$/i);
    if (m) {
      const date = `${m[3]}-${m[2]}-${m[1]}`;
      if (validDate(date)) links.set(href, { url: href, date });
    }
  }
  return [...links.values()].sort((a, b) => b.date.localeCompare(a.date));
}

export const MINTI_NEWS = "https://minti.rks-gov.net/lajme/";

export function mintiNoticeImage(html: string, date: string) {
  const heading = html.match(/<h1\b[^>]*>([^<]*)<\/h1>/i)?.[1];
  if (!heading || !heading.includes(date.split("-").reverse().join("."))) return null;
  return html.match(/<meta property="og:image" content="(https:\/\/minti\.rks-gov\.net\/wp-content\/uploads\/\d{4}\/\d{2}\/[a-z0-9_.-]+\.(?:jpg|png))"\s*\/?>/i)?.[1] ?? null;
}
