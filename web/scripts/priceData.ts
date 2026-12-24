/**
 * Build-time fuel price context for the prerender, sitemap and SEO checks.
 * Uses the same resolved EU reference and weekly trends as the React app (src/config/webReference.ts).
 */
import type { LatestEurope } from "../src/models/fuel";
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
