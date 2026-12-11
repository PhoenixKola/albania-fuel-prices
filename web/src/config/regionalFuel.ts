import bulletin from "../../../data/v2/eu-weekly.json";

export const bulletinSource = "https://energy.ec.europa.eu/data-and-analysis/weekly-oil-bulletin_en";
export const bulletinLicense = "https://creativecommons.org/licenses/by/4.0/";
export const distributionOrigin = "https://karburantisot.com";
export const marketNames = {
  GR: { en: "Greece", sq: "Greqi" },
  HR: { en: "Croatia", sq: "Kroaci" },
  IT: { en: "Italy", sq: "Itali" },
} as const;
export const fuelNames = {
  diesel: { en: "Diesel", sq: "Naftë" },
  gasoline95: { en: "Petrol 95", sq: "Benzinë 95" },
} as const;
export const markets = ["GR", "HR", "IT"] as const;
export const fuels = ["diesel", "gasoline95"] as const;
export const locales = ["en", "sq"] as const;
export const themes = ["auto", "light", "dark"] as const;

type Market = typeof markets[number];
type Fuel = typeof fuels[number];
type Locale = typeof locales[number];
type Theme = typeof themes[number];
type Choice = { market: Market; fuel: Fuel; lang: Locale; theme: Theme };

export function embedPath({ market, fuel, lang, theme }: Choice) {
  return `/embed/fuel-${market.toLowerCase()}-${fuel}-${lang}-${theme}`;
}

export function parseEmbedPath(path: string): Choice | null {
  const match = /^\/embed\/fuel-(gr|hr|it)-(diesel|gasoline95)-(en|sq)-(auto|light|dark)$/.exec(path);
  return match ? { market: match[1].toUpperCase() as Market, fuel: match[2] as Fuel, lang: match[3] as Locale, theme: match[4] as Theme } : null;
}

type Week = { as_of: string; countries: Record<string, Partial<Record<Fuel, number>>> };
type Bulletin = { schema: string; category: string; source_id: string; weeks: Week[] };
const DAY = 86_400_000;
const weekTime = (date: string) => {
  const time = Date.parse(`${date}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === date &&
    new Date(time).getUTCDay() === 1 ? time : NaN;
};
const milli = (price?: number) =>
  typeof price === "number" && Number.isFinite(price) && price >= 0.1 && price <= 5
    ? Math.round(price * 1_000)
    : null;

export function regionalFuelReport(file: Bulletin = bulletin, now = new Date()) {
  const validSource = file.schema === "karburanti.eu-weekly.v1" && file.category === "national-reference"
    && file.source_id === "eu-weekly-oil-bulletin";
  const weeks = validSource ? file.weeks.filter((week) => weekTime(week.as_of) <= +now)
    .sort((a, b) => b.as_of.localeCompare(a.as_of)) : [];
  const latest = weeks[0];
  const previousTime = latest ? weekTime(latest.as_of) - 7 * DAY : NaN;
  const previous = weeks.find((week) => weekTime(week.as_of) === previousTime);
  const rows = markets.flatMap((market) => fuels.map((fuel) => {
    const eurMilliPerL = milli(latest?.countries[market]?.[fuel]);
    const earlier = milli(previous?.countries[market]?.[fuel]);
    return {
      market, fuel, eurMilliPerL,
      tankEuroCents: eurMilliPerL == null ? null : eurMilliPerL * 5,
      weekDeltaMilli: eurMilliPerL == null || earlier == null ? null : eurMilliPerL - earlier,
    };
  }));
  return {
    asOf: latest?.as_of ?? null,
    previous: previous?.as_of ?? null,
    reviewBy: latest ? new Date(weekTime(latest.as_of) + 10 * DAY).toISOString().slice(0, 10) : null,
    delayed: latest ? +now >= weekTime(latest.as_of) + 10 * DAY : false,
    coverage: latest ? Object.keys(latest.countries).length : 0,
    source: bulletinSource,
    license: bulletinLicense,
    category: "national-reference" as const,
    taxesIncluded: true,
    rows,
    tankSpreads: fuels.flatMap(fuel => {
      const prices = rows.filter(row => row.fuel === fuel)
        .map(row => row.tankEuroCents).filter((price): price is number => price != null);
      return prices.length < 2 ? [] : [{ fuel, markets: prices.length, euroCents: Math.max(...prices) - Math.min(...prices) }];
    }),
  };
}

export function euro(value: number, lang: Locale, decimals: number, signed = false) {
  return new Intl.NumberFormat(lang === "sq" ? "sq-AL" : "en-GB", {
    style: "currency", currency: "EUR", minimumFractionDigits: decimals, maximumFractionDigits: decimals,
    signDisplay: signed ? "exceptZero" : "auto",
  }).format(value);
}

export function reportDate(value: string, lang: Locale) {
  return new Intl.DateTimeFormat(lang === "sq" ? "sq-AL" : "en-GB", {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}

export function embedSnippet(choice: Choice) {
  const src = distributionOrigin + embedPath(choice);
  return [
    `<iframe src="${src}" title="${choice.lang === "sq" ? "Çmimi referencë i karburantit" : "Fuel price reference"}" width="100%" height="380" loading="lazy" referrerpolicy="no-referrer" sandbox="allow-popups allow-popups-to-escape-sandbox"></iframe>`,
    `<p><a href="${distributionOrigin}/market-report#eu-weekly">Karburanti Sot · ${choice.lang === "sq" ? "Buletini i BE-së" : "EU fuel report"}</a></p>`,
  ].join("\n");
}
