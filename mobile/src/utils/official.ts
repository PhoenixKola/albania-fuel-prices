import { closedAlbaniaNotice } from "../../../shared/albaniaBoard";
export type RegulationStatus = "current" | "unconfirmed" | "expired" | "superseded";

type PerLitre = { amount: string; currency: "ALL" | "EUR"; unit: "L" };
export type CeilingPrice = PerLitre & { fuel: "gasoline95" | "gasoline" | "diesel" | "lpg"; raw_label: string; scope: "retail" | "wholesale" };

export type OfficialCeiling = {
  id: string;
  authority: string;
  decision_number: string;
  decision_date: string;
  source_url: string;
  effective_from: string;
  expires_at: string | null;
  superseded_by: string | null;
  prices: CeilingPrice[];
};

export type MarginRule = {
  id: string;
  authority: string;
  source_url: string;
  published_at: string;
  effective_from: string | null;
  expires_at: string | null;
  temporary: boolean;
  margins: Array<PerLitre & { scope: "retail" | "wholesale"; basis: string }>;
  superseded_by: string | null;
};

export type MarketRegulation = { index_url: string; checked_on: string | null; ceilings: OfficialCeiling[]; rules: MarginRule[] };
export type OfficialFile = { schema: "karburanti.official.v1"; policy: { current_window_days: number; recheck_max_age_days: number }; markets: Record<string, MarketRegulation> };

const DAY = 86_400_000;
const DECIMAL = /^\d+(\.\d+)?$/;
const HTTPS = /^https:\/\//;

/** Returns null for anything that is not the v1 contract, so an unexpected file shows no figures. */
export function readOfficial(value: unknown): OfficialFile | null {
  try {
    const file = value as OfficialFile;
    if (!file || file.schema !== "karburanti.official.v1" || typeof file.markets !== "object" || !file.policy) return null;
    for (const market of Object.values(file.markets)) {
      if (!Array.isArray(market.ceilings) || !Array.isArray(market.rules)) return null;
      for (const c of market.ceilings) {
        if (!HTTPS.test(c.source_url) || !Number.isFinite(Date.parse(c.effective_from))) return null;
        if (!c.prices.every((p) => DECIMAL.test(p.amount) && p.unit === "L" && (p.currency === "ALL" || p.currency === "EUR"))) return null;
      }
      for (const r of market.rules) {
        if (!HTTPS.test(r.source_url) || !Number.isFinite(Date.parse(r.published_at))) return null;
        if (!r.margins.every((m) => DECIMAL.test(m.amount) && m.unit === "L")) return null;
      }
    }
    return file;
  } catch {
    return null;
  }
}

/** Mirrors ingest/v2/contracts.ts and web/src/models/official.ts regulationStatus: "current" needs a recent effective date and a recent recheck. */
export function regulationStatus(
  record: { effective_from: string | null; published_at?: string; expires_at: string | null; superseded_by: string | null },
  checkedOn: string | null,
  now: Date,
  policy: OfficialFile["policy"],
): RegulationStatus {
  if (record.superseded_by) return "superseded";
  if (record.expires_at && now.getTime() >= Date.parse(record.expires_at)) return "expired";
  const start = Date.parse(record.effective_from ?? "");
  if (!Number.isFinite(start) || start > now.getTime()) return "unconfirmed";
  if (!checkedOn || now.getTime() - Date.parse(`${checkedOn}T00:00:00Z`) > policy.recheck_max_age_days * DAY) return "unconfirmed";
  if (now.getTime() - start > policy.current_window_days * DAY) return "unconfirmed";
  return "current";
}

export type MarketOfficialView =
  | { kind: "ceiling"; record: OfficialCeiling; status: RegulationStatus; checkedOn: string | null; indexUrl: string }
  | { kind: "rule"; record: MarginRule; status: RegulationStatus; checkedOn: string | null; indexUrl: string };

export const OFFICIAL_MARKETS: Record<string, "AL" | "XK"> = { Albania: "AL", Kosovo: "XK" };

/** newerNotice: date of a dated regional price notice; a decision older than it no longer describes the pump price. */
export function marketOfficial(market: "AL" | "XK", now: Date, file: OfficialFile | null, newerNotice: string | null = null): MarketOfficialView | null {
  const m = file?.markets[market];
  if (!m || !file) return null;
  const ceiling = m.ceilings.find((c) => !c.superseded_by);
  if (ceiling) {
    if (newerNotice && ceiling.effective_from.slice(0, 10) < newerNotice.slice(0, 10)) return null;
    const closed = market === "AL" && closedAlbaniaNotice(ceiling.decision_date, now.toISOString().slice(0, 10));
    return { kind: "ceiling", record: ceiling, status: closed ? "expired" : regulationStatus(ceiling, m.checked_on, now, file.policy), checkedOn: m.checked_on, indexUrl: m.index_url };
  }
  const rule = m.rules.find((r) => !r.superseded_by);
  if (rule) return { kind: "rule", record: rule, status: regulationStatus(rule, m.checked_on, now, file.policy), checkedOn: m.checked_on, indexUrl: m.index_url };
  return null;
}

/** The decision's own local date and time, without converting to the viewer's zone. */
export function statedLocalTime(instant: string): { date: string; time: string | null } {
  const m = instant.match(/^(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2}))?/);
  return { date: m?.[1] ?? instant, time: m?.[2] ?? null };
}
