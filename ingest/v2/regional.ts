import { AL_BOARD_CLOSURE } from "../../shared/albaniaBoard";

export type RegionalMarket = "AL" | "XK";
export type RegionalFuel = "diesel" | "gasoline" | "gasoline95" | "lpg" | "gas";
export type RegionalNotice = {
  market: RegionalMarket;
  date: string;
  through?: string;
  /** reported-pump: press-reported Albanian pump prices after the price board closed. */
  tier: "authority-announcement" | "reported-ceiling" | "reported-pump";
  time?: string;
  daily: boolean;
  scope: "retail" | "station-announcement";
  currency: "ALL" | "EUR";
  unit: "L";
  prices: Partial<Record<RegionalFuel, string>>;
  sources: { publisher: string; url: string }[];
  reviewedOn: string;
  document?: { url: string; sha256: string; method?: "ocr-validated" };
};

export const publishers = {
  "www.dogana.gov.al": "Albanian Customs",
  "financa.gov.al": "Ministria e Financave",
  "qbz.gov.al": "Fletorja Zyrtare",
  "minti.rks-gov.net": "MINTI",
  "shqiptarja.com": "Shqiptarja.com",
  "kohajone.com": "Koha Jonë",
  "rtsh.al": "RTSH",
  "ata.gov.al": "ATA",
  "www.dukagjini.com": "Dukagjini",
  "zeri.info": "Zëri",
} as const;
const authorityHosts = { AL: ["www.dogana.gov.al", "financa.gov.al", "qbz.gov.al"], XK: ["minti.rks-gov.net"] };
const reportHosts = { AL: ["shqiptarja.com", "kohajone.com", "rtsh.al", "ata.gov.al"], XK: ["www.dukagjini.com", "zeri.info"] };
const validDate = (date: string) => /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date;
const validRange = (date: string, through: string) => validDate(through) && through > date && Date.parse(through) - Date.parse(date) <= 7 * 86_400_000;
export type RegionalLead = { url: string; date: string; through?: string; revision?: boolean };

export function validateRegional(input: unknown, today: string) {
  if (!Array.isArray(input) || input.length > 60) throw new Error("Invalid regional records");
  const seen = new Set<string>();
  const rows = input as RegionalNotice[];
  for (const row of rows) {
    if (!row || (row.market !== "AL" && row.market !== "XK") || !validDate(row.date) ||
      !validDate(row.reviewedOn) || row.reviewedOn < row.date || row.reviewedOn > today ||
      !["authority-announcement", "reported-ceiling", "reported-pump"].includes(row.tier) ||
      (row.tier === "reported-pump" && (row.market !== "AL" || row.date < AL_BOARD_CLOSURE.date)) ||
      (row.tier === "reported-ceiling" && row.market === "AL" && row.date >= AL_BOARD_CLOSURE.date) ||
      row.daily !== (row.market === "XK") || (row.through !== undefined && (!row.daily || !validRange(row.date, row.through))) ||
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
    if (sources.size !== row.sources.length || sources.size < (row.tier === "authority-announcement" ? 1 : 2)) throw new Error("Insufficient independent regional sources");
    if (row.document && (row.market !== "XK" || row.tier !== "authority-announcement" ||
      !/^https:\/\/minti\.rks-gov\.net\/wp-content\/uploads\/\d{4}\/\d{2}\/[a-z0-9_.-]+\.(?:jpg|png)$/i.test(row.document.url) ||
      !/^[a-f0-9]{64}$/i.test(row.document.sha256) || (row.document.method !== undefined && row.document.method !== "ocr-validated"))) throw new Error("Invalid official image evidence");
    for (const [fuel] of prices) {
      const key = `${row.market}/${row.date}/${row.tier}/${row.scope}/${fuel}`;
      if (seen.has(key)) throw new Error("Conflicting or duplicate regional reading");
      seen.add(key);
    }
  }
  return [...rows].sort((a, b) => b.date.localeCompare(a.date) || a.market.localeCompare(b.market));
}

export function mintiDailyLinks(html: string) {
  const links = new Map<string, RegionalLead>();
  for (const [, href] of html.matchAll(/(?:href=["']|<loc>)(https:\/\/minti\.rks-gov\.net\/(?:sr\/|en\/)?news\/[^"'<>\s]+?)(?=["'<])/gi)) {
    const m = href.match(/\/(?:cmimet-e-derivateve-te-naftes|cene-naftnih-derivata|prices-of-petroleum-products)[a-z-]*-(\d{1,2})(?:-(\d{1,2}))?-(\d\d)-(\d{4})\/?$/i);
    if (m) {
      const date = `${m[4]}-${m[3]}-${m[1].padStart(2, "0")}`;
      const through = m[2] ? `${m[4]}-${m[3]}-${m[2].padStart(2, "0")}` : undefined;
      if (validDate(date) && (!through || validRange(date, through))) links.set(href, through ? { url: href, date, through } : { url: href, date });
    }
  }
  return [...links.values()].sort((a, b) => b.date.localeCompare(a.date));
}

export const MINTI_NEWS = "https://minti.rks-gov.net/lajme/";
export const MINTI_HOME = "https://minti.rks-gov.net/";
export const ALBANIA_NOTICE_FEED = "https://ata.gov.al/?s=bordi+transparences&feed=rss2";

/** The agency's RSS search is a discovery index. Its articles do not enter the price feed automatically. */
export function albaniaNoticeLinks(rss: string): RegionalLead[] {
  if (!/<rss\b/i.test(rss) || !/<channel\b/i.test(rss)) throw new Error("Albanian Telegraphic Agency search feed is unavailable.");
  return [...rss.matchAll(/<item\b[^>]*>[\s\S]*?<\/item>/gi)].flatMap(([item]) => {
    const title = item.match(/<title>([^<]+)<\/title>/i)?.[1] ?? "";
    const url = item.match(/<link>(https:\/\/(?:www\.)?ata\.gov\.al\/\d{4}\/\d{2}\/\d{2}\/[a-z\d-]+\/)\s*<\/link>/i)?.[1];
    if (!url || !/bordi\s+i\s+transparenc/i.test(title) || !/karburant|naft|benzin/i.test(title)) return [];
    // Announcements about ending the price board do not supply a dated price ceiling.
    if (/mbyllet\s+bordi|mbylljen\s+e\s+bordit/i.test(title)) return [];
    const date = new URL(url).pathname.slice(1, 11).replaceAll("/", "-");
    return validDate(date) ? [{ url, date }] : [];
  }).sort((a, b) => b.date.localeCompare(a.date));
}

export function mintiNoticeImage(html: string, date: string, through?: string) {
  const heading = html.match(/<h1\b[^>]*>([^<]*)<\/h1>/i)?.[1];
  const [year, month, day] = date.split("-");
  const start = through ? `${day}-${through.slice(-2)}` : day;
  if (!heading || !heading.replace(/[–—]/g, "-").replace(/\s*-\s*/g, "-").includes(`${start}.${month}.${year}`)) return null;
  return html.match(/<meta property="og:image" content="(https:\/\/minti\.rks-gov\.net\/wp-content\/uploads\/\d{4}\/\d{2}\/[a-z0-9_.-]+\.(?:jpg|png))"\s*\/?>/i)?.[1] ?? null;
}
