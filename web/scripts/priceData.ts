/**
 * Build-time fuel price data for the prerender step.
 *
 * Uses the same resolved EU reference and weekly trends as the React app
 * (src/config/webReference.ts) and renders static HTML fragments (price tables, trend summaries) that get baked
 * into the prerendered pages. This is what makes the crawlable HTML actually
 * contain the prices the page titles promise.
 *
 * Every renderer degrades to an empty string or "n/a" instead of throwing —
 * a data glitch must never fail the daily build.
 */

import { COUNTRY_EDITORIAL } from "../src/config/countryContent";
import { isEuropeanCountry } from "../src/utils/regions";
import type { LatestEurope } from "../src/models/fuel";
import { marketDate, describeMarketDate } from "../src/models/marketDate";
import { WEB_REFERENCE, WEB_TRENDS } from "../src/config/webReference";

export type FuelPrices = {
  petrol: number | null;
  diesel: number | null;
  lpg: number | null;
};

type TrendSeries = {
  gasoline95: (number | null)[];
  diesel: (number | null)[];
  lpg: (number | null)[];
};

export type PriceContext = {
  /** False when the data files could not be read; renderers return "". */
  ok: boolean;
  latest: LatestEurope | null;
  /** ISO date the prices refer to, e.g. "2026-07-06". */
  asOf: string;
  /** Human-readable form, e.g. "6 July 2026". */
  asOfLabel: string;
  source: string;
  sourceUrl: string;
  /** Indicative ALL per EUR rate for the Albania page, null = omit column. */
  allPerEur: number | null;
  fxDate?: string | null;
  prices: Map<string, FuelPrices>;
  trendDates: string[];
  trends: Record<string, TrendSeries>;
};

// ─── Loading ────────────────────────────────────────────────────────────────

export async function loadPriceContext(): Promise<PriceContext> {
  const empty: PriceContext = {
    ok: false,
    latest: null,
    asOf: "",
    asOfLabel: "",
    source: "",
    sourceUrl: "",
    allPerEur: null,
    prices: new Map(),
    trendDates: [],
    trends: {},
  };

  const latest: LatestEurope = WEB_REFERENCE;
  if (!latest.as_of) {
    console.warn("⚠ priceData: no accepted EU Weekly Oil Bulletin week — prerendering without price tables.");
    return empty;
  }

  const prices = new Map<string, FuelPrices>();
  for (const c of latest.countries) {
    if (c.provenance === "unavailable") continue;
    prices.set(c.country, {
      petrol: c.gasoline95_eur ?? null,
      diesel: c.diesel_eur ?? null,
      lpg: c.lpg_eur ?? null,
    });
  }

  const trendDates: string[] = WEB_TRENDS?.dates ?? [];
  const trends: Record<string, TrendSeries> = WEB_TRENDS?.countries ?? {};

  const fx = await fetchAllPerEur();
  return {
    ok: true,
    latest,
    asOf: latest.as_of,
    asOfLabel: formatDate(latest.as_of),
    source: latest.source,
    sourceUrl: latest.source_url ?? "",
    allPerEur: fx?.rate ?? null,
    fxDate: fx?.date ?? null,
    prices,
    trendDates,
    trends,
  };
}

/** Omit ALL conversion when the current indicative rate cannot be fetched. */
async function fetchAllPerEur(): Promise<{ rate: number; date: string | null } | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const r = await fetch(
      "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/eur.json",
      { signal: controller.signal }
    );
    if (!r.ok) throw new Error(`${r.status}`);
    const json = (await r.json()) as { date?: string; eur?: { all?: number } };
    const rate = json.eur?.all;
    if (typeof rate === "number" && rate > 50 && rate < 250) return { rate, date: json.date ?? null };
    throw new Error("rate out of plausible range");
  } catch {
    console.warn("FX fetch failed; ALL conversion unavailable.");
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// ─── Formatting helpers ─────────────────────────────────────────────────────

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function formatDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
}

export function fmtEur(value: number | null): string {
  return value == null ? "n/a" : `€${value.toFixed(3)}`;
}

function fmtAll(valueEur: number | null, allPerEur: number | null): string {
  if (valueEur == null || allPerEur == null) return "n/a";
  return `${Math.round(valueEur * allPerEur)} ALL`;
}

/** 30-day change from the first to the last non-null point of a series. */
function seriesChange(series: (number | null)[] | undefined, dates: string[], accepted: number | null | undefined): { from: number; to: number; pct: number; since: string } | null {
  if (!series) return null;
  const points = series.map((value,i) => ({ value, date: dates[i] })).filter((p): p is { value: number; date: string } => typeof p.value === "number" && !!p.date);
  const last = points.at(-1);
  if (!last || last.value !== accepted) return null;
  const target = Date.parse(last.date) - 30 * 86400000;
  const earlier = points.slice().reverse().find(p => Date.parse(p.date) <= target);
  if (!earlier || target - Date.parse(earlier.date) > 7 * 86400000) return null;
  const from = earlier.value;
  const to = last.value;
  if (from === 0) return null;
  return { from, to, pct: ((to - from) / from) * 100, since: earlier.date };
}

function fmtChange(change: { pct: number } | null): string {
  if (!change) return "—";
  if (Math.abs(change.pct) < 0.05) return "unchanged";
  const sign = change.pct > 0 ? "+" : "−";
  return `${sign}${Math.abs(change.pct).toFixed(1)}%`;
}

function esc(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** A market whose date differs from the feed-wide reading says so in its own row. */
export function marketRowNote(ctx: PriceContext, country: string): string {
  const info = marketDate(ctx.latest?.countries.find((row) => row.country === country), ctx.asOf);
  if (info.status === "verified" && info.date === ctx.asOf) return "";
  const described = describeMarketDate(info, "en", "long");
  return info.status === "verified" ? `Source date ${described.plain}` : described.plain;
}

function sourceLink(ctx: PriceContext, market: { source?: string; source_url?: string; provenance?: string } | undefined): string {
  if (market?.source) return market.source_url ? `<a href="${esc(market.source_url)}" target="_blank" rel="noopener noreferrer">${esc(market.source)}</a>` : esc(market.source);
  if (market?.provenance) return "previous collected value; market source unverified";
  return ctx.sourceUrl ? `<a href="${esc(ctx.sourceUrl)}" target="_blank" rel="noopener noreferrer">${esc(ctx.source)}</a>` : esc(ctx.source);
}

function rowLabel(ctx: PriceContext, country: string, inner: string): string {
  const note = marketRowNote(ctx, country);
  return note ? `${inner}<br><small>${esc(note)}</small>` : inner;
}

const FUEL_ROWS: { key: keyof FuelPrices; trendKey: keyof TrendSeries; label: string; shortName: string }[] = [
  { key: "petrol", trendKey: "gasoline95", label: "Petrol (Gasoline 95)", shortName: "petrol" },
  { key: "diesel", trendKey: "diesel", label: "Diesel", shortName: "diesel" },
  { key: "lpg", trendKey: "lpg", label: "LPG (Autogas)", shortName: "LPG" },
];

// ─── Renderers ──────────────────────────────────────────────────────────────

/**
 * Price table + trend summary for one country page. Rendered as the first
 * section under the H1 so the "prices today" promise is met immediately.
 */
export function renderCountryPriceSection(
  ctx: PriceContext,
  country: { dataCountryName: string; label: string }
): string {
  if (!ctx.ok) return "";
  const prices = ctx.prices.get(country.dataCountryName);
  const market = ctx.latest?.countries.find((row) => row.country === country.dataCountryName);
  const marketDate = market?.provenance === "historical-fallback" || market?.provenance === "date-unverified"
    ? market.source_as_of ?? (market.last_observed_at ? `observed ${market.last_observed_at}` : "unverified")
    : market?.source_as_of ?? ctx.asOfLabel;

  if (!prices) {
    const official = country.dataCountryName === "Albania" || country.dataCountryName === "Kosovo";
    return `
        <section class="contentSection">
          <h2 class="contentHeading">National fuel reference for ${esc(country.label)}</h2>
          <p class="contentBody">There is no licensed current national reference price for ${esc(country.label)} on this site, so no figure is shown rather than an estimate. The European Commission's Weekly Oil Bulletin covers EU member states only.${official ? " The official decision below is shown separately with its own date and status; a regulatory maximum is not a pump price." : ""} For EU markets, see the <a href="/rankings">EU-27 fuel price ranking</a>.</p>
          <p class="contentBody">Plan with the <a href="/trip-cost-calculator">trip fuel budget</a> or <a href="/fuel-detour-calculator">compare a refuelling detour</a> using a price you enter, or <a href="/stations">find listed stations</a>. You can also <a href="/compare">compare EU reference markets</a>.</p>
        </section>`;
  }

  const showAll = country.dataCountryName === "Albania" && ctx.allPerEur != null;
  const trend = ctx.trends[country.dataCountryName];

  const rows = FUEL_ROWS.map((fuel) => {
    const change = seriesChange(trend?.[fuel.trendKey], ctx.trendDates, prices[fuel.key]);
    const allCell = showAll ? `<td>${fmtAll(prices[fuel.key], ctx.allPerEur)}</td>` : "";
    return `
            <tr>
              <th scope="row">${fuel.label}</th>
              <td>${fmtEur(prices[fuel.key])}</td>${allCell}
              <td>${fmtChange(change)}</td>
            </tr>`;
  }).join("");

  return `
        <section class="contentSection">
          <h2 class="contentHeading">Fuel reference prices in ${esc(country.label)} (${esc(marketDate)})</h2>
          <table class="contentTable">
            <thead>
              <tr>
                <th scope="col">Fuel type</th>
                <th scope="col">Price (EUR/L)</th>${showAll ? `\n                <th scope="col">≈ Price (ALL/L)</th>` : ""}
                <th scope="col">30-day change</th>
              </tr>
            </thead>
            <tbody>${rows}
            </tbody>
          </table>
          <p class="contentBody">${renderTrendSentence(ctx, country)}</p>
          <p class="contentBody">Plan with the <a href="/trip-cost-calculator">trip fuel budget</a>, <a href="/fuel-detour-calculator">compare a refuelling detour</a>, or <a href="/stations">find listed stations</a>.</p>
          <p class="contentBodyMuted">National weekly reference (consumer price including taxes) for the week of ${esc(marketDate)}, from ${sourceLink(ctx, market)}, CC BY 4.0${showAll ? ". ALL values are indicative conversions at a mid-market exchange rate" : ""}. The 30-day change compares the Commission week at least 30 days earlier. Individual station prices vary — see <a href="/methodology">our methodology</a>.</p>
        </section>`;
}

/** One-sentence 30-day trend summary, unique per country, changes daily. */
export function renderTrendSentence(
  ctx: PriceContext,
  country: { dataCountryName: string; label: string }
): string {
  const trend = ctx.trends[country.dataCountryName];
  if (!trend) return "";

  const parts: string[] = [];
  for (const fuel of FUEL_ROWS) {
    const change = seriesChange(trend[fuel.trendKey], ctx.trendDates, ctx.prices.get(country.dataCountryName)?.[fuel.key]);
    if (!change || change.to !== ctx.prices.get(country.dataCountryName)?.[fuel.trendKey === "gasoline95" ? "petrol" : fuel.trendKey]) continue;
    if (Math.abs(change.pct) < 0.05) {
      parts.push(`${fuel.shortName} held steady at ${fmtEur(change.to)}`);
    } else {
      const dir = change.pct > 0 ? "rose" : "fell";
      parts.push(
        `${fuel.shortName} ${dir} from ${fmtEur(change.from)} to ${fmtEur(change.to)} (${fmtChange(change)})`
      );
    }
  }
  if (!parts.length) return "";
  const since = seriesChange(trend.diesel, ctx.trendDates, ctx.prices.get(country.dataCountryName)?.diesel)?.since ?? seriesChange(trend.gasoline95, ctx.trendDates, ctx.prices.get(country.dataCountryName)?.petrol)?.since;
  return `Between the Commission weeks of ${esc(since ?? "")} and ${esc(ctx.trendDates.at(-1) ?? "")} in ${esc(country.label)}, ${parts.join(", ")} per liter.`;
}

/** Homepage snapshot: all 10 covered countries, sorted cheapest petrol first. */
export function renderHomeSnapshot(ctx: PriceContext): string {
  if (!ctx.ok) return "";

  const covered = COUNTRY_EDITORIAL
    .map((c) => ({ c, p: ctx.prices.get(c.dataCountryName) }))
    .filter((x) => x.p)
    .sort((a, b) => (a.p!.petrol ?? Infinity) - (b.p!.petrol ?? Infinity));
  if (!covered.length) return "";

  const rows = covered
    .map(
      ({ c, p }) => `
            <tr>
              <th scope="row">${rowLabel(ctx, c.dataCountryName, `<a href="/fuel-prices/${c.slug}">${esc(c.label)}</a>`)}</th>
              <td>${fmtEur(p!.petrol)}</td>
              <td>${fmtEur(p!.diesel)}</td>
              <td>${fmtEur(p!.lpg)}</td>
            </tr>`
    )
    .join("");

  return `
        <section class="contentSection">
          <h2 class="contentHeading">EU reference prices at a glance (week of ${ctx.asOfLabel})</h2>
          <table class="contentTable">
            <thead>
              <tr>
                <th scope="col">Country</th>
                <th scope="col">Petrol (EUR/L)</th>
                <th scope="col">Diesel (EUR/L)</th>
                <th scope="col">LPG (EUR/L)</th>
              </tr>
            </thead>
            <tbody>${rows}
            </tbody>
          </table>
          <p class="contentBodyMuted">European Commission Weekly Oil Bulletin, consumer prices including taxes for the week of ${ctx.asOfLabel}. Sorted by petrol price, cheapest first. Albania, Kosovo and other non-EU markets have no licensed current national reference here; their pages show official decisions where available.</p>
        </section>`;
}

/** Full European ranking table for the /rankings page. */
export function renderRankingsTable(ctx: PriceContext): string {
  if (!ctx.ok) return "";

  const europe = [...ctx.prices.entries()]
    .filter(([name]) => isEuropeanCountry(name))
    .filter(([, p]) => p.petrol != null)
    .sort((a, b) => a[1].petrol! - b[1].petrol!);
  if (!europe.length) return "";

  const covered = new Map(COUNTRY_EDITORIAL.map((c) => [c.dataCountryName, c.slug]));

  const rows = europe
    .map(([name, p], i) => {
      const slug = covered.get(name);
      const label = rowLabel(ctx, name, slug ? `<a href="/fuel-prices/${slug}">${esc(name)}</a>` : esc(name));
      return `
            <tr${name === "Albania" ? ' class="contentTableHighlight"' : ""}>
              <td>${i + 1}</td>
              <th scope="row">${label}</th>
              <td>${fmtEur(p.petrol)}</td>
              <td>${fmtEur(p.diesel)}</td>
            </tr>`;
    })
    .join("");

  return `
        <section class="contentSection">
          <h2 class="contentHeading">EU-27 fuel price ranking (week of ${ctx.asOfLabel})</h2>
          <p class="contentBody">EU member states with a reported petrol price for this week, ranked cheapest first. Diesel is shown alongside for comparison. Non-EU markets are not ranked because no licensed current reference is available for them.</p>
          <table class="contentTable">
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Country</th>
                <th scope="col">Petrol (EUR/L)</th>
                <th scope="col">Diesel (EUR/L)</th>
              </tr>
            </thead>
            <tbody>${rows}
            </tbody>
          </table>
          <p class="contentBodyMuted">European Commission Weekly Oil Bulletin, consumer prices including taxes for the week of ${ctx.asOfLabel}, in EUR per litre (the Commission converts non-euro member states). CC BY 4.0.</p>
        </section>`;
}

/** Real-number Albania-vs-neighbors deltas for the /compare page. */
export function renderComparePairs(ctx: PriceContext): string {
  if (!ctx.ok) return "";
  const albania = ctx.prices.get("Albania");
  if (!albania) {
    const neighbours = ["Greece", "Italy", "Croatia"].map((name) => ({ name, p: ctx.prices.get(name) })).filter((x): x is { name: string; p: FuelPrices } => !!x.p);
    if (!neighbours.length) return "";
    const covered = new Map(COUNTRY_EDITORIAL.map((c) => [c.dataCountryName, c.slug]));
    return `
        <section class="contentSection">
          <h2 class="contentHeading">Albania and nearby EU reference markets</h2>
          <p class="contentBody">Albania has no licensed current national reference on this site, so no Albania difference is calculated. Nearby EU references for the week of ${ctx.asOfLabel}: ${neighbours.map(({ name, p }) => `${covered.has(name) ? `<a href="/fuel-prices/${covered.get(name)}">${esc(name)}</a>` : esc(name)} petrol ${fmtEur(p.petrol)}/L, diesel ${fmtEur(p.diesel)}/L`).join("; ")}. Albania's official decisions are on the <a href="/fuel-prices/albania">Albania page</a>.</p>
        </section>`;
  }

  const partners = ["Kosovo", "Greece", "Italy", "Montenegro", "North Macedonia"]
    .map((name) => ({ name, p: ctx.prices.get(name) }))
    .filter((x): x is { name: string; p: FuelPrices } => x.p != null);
  if (!partners.length) return "";

  const covered = new Map(COUNTRY_EDITORIAL.map((c) => [c.dataCountryName, c.slug]));

  const rows = partners
    .map(({ name, p }) => {
      const slug = covered.get(name);
      const label = rowLabel(ctx, name, slug ? `<a href="/fuel-prices/${slug}">${esc(name)}</a>` : esc(name));
      const delta = (theirs: number | null, ours: number | null): string => {
        if (theirs == null || ours == null) return "n/a";
        const d = theirs - ours;
        const sign = d > 0 ? "+" : d < 0 ? "−" : "±";
        return `${sign}€${Math.abs(d).toFixed(3)}`;
      };
      return `
            <tr>
              <th scope="row">${label}</th>
              <td>${fmtEur(p.petrol)} (${delta(p.petrol, albania.petrol)})</td>
              <td>${fmtEur(p.diesel)} (${delta(p.diesel, albania.diesel)})</td>
            </tr>`;
    })
    .join("");

  return `
        <section class="contentSection">
          <h2 class="contentHeading">Albania versus nearby reference markets</h2>
          <p class="contentBody">Using the main source reading dated ${ctx.asOfLabel}, Albania's petrol reference is ${fmtEur(albania.petrol)}/L and diesel ${fmtEur(albania.diesel)}/L. Positive differences mean a higher reference in the listed market. Kosovo may have a different or unverified source date; check its country page. Individual pumps vary.</p>
          <table class="contentTable">
            <thead>
              <tr>
                <th scope="col">Country</th>
                <th scope="col">Petrol (vs Albania)</th>
                <th scope="col">Diesel (vs Albania)</th>
              </tr>
            </thead>
            <tbody>${rows}
            </tbody>
          </table>
        </section>`;
}
