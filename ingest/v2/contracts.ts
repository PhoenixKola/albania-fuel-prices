/**
 * Versioned data contracts for data/v2/*. The legacy files (data/latest.json,
 * history.json, trends.json) keep their own schema for installed clients; the
 * categories below never enter those files, their averages, rankings or alerts.
 */

/** National reference averages, official limits, rules and station prices are separate categories. */
export type DataCategory =
  | "national-reference"
  | "official-ceiling"
  | "margin-rule"
  | "station-retail"
  | "historical-observation"
  | "estimate"
  | "user-report";

/** `gasoline` is used when an authority does not state the octane grade; it is never compared with gasoline95. */
export type FuelId = "gasoline95" | "gasoline" | "diesel" | "lpg";

/** Decimal kept as a string exactly as published; parse only for display. */
export type Decimal = string;

export type PerLitre = { amount: Decimal; currency: "ALL" | "EUR"; unit: "L" };

export type Verification = {
  method: "official-page-parser" | "reviewed-import";
  verified_at_utc: string;
  evidence_url: string;
  reviewer?: string;
};

export type CeilingPrice = PerLitre & { fuel: FuelId; raw_label: string; scope: "retail" | "wholesale" };

export type OfficialCeiling = {
  id: string;
  market: string;
  category: "official-ceiling";
  authority: string;
  publisher: string;
  decision_number: string;
  decision_date: string;
  source_url: string;
  /** Local-time instant with explicit offset, as stated in the decision. */
  effective_from: string;
  /** null = the decision names no end date. That is not permanent validity. */
  expires_at: string | null;
  validity_text: string;
  superseded_by: string | null;
  prices: CeilingPrice[];
  verification: Verification;
};

export type MarginRule = {
  id: string;
  market: string;
  category: "margin-rule";
  authority: string;
  source_url: string;
  published_at: string;
  effective_from: string | null;
  expires_at: string | null;
  temporary: boolean;
  scope_text: string;
  /** Margins above an unpublished supply price: explanatory, never a pump price. */
  margins: Array<PerLitre & { scope: "retail" | "wholesale"; basis: string }>;
  superseded_by: string | null;
  verification: Verification;
};

export type MarketRegulation = {
  /** The authority's index/discovery URL that is rechecked. */
  index_url: string;
  /** UTC date of the last successful recheck that found no newer decision. */
  checked_on: string | null;
  ceilings: OfficialCeiling[];
  rules: MarginRule[];
};

export type OfficialFile = {
  schema: "karburanti.official.v1";
  policy: { current_window_days: number; recheck_max_age_days: number };
  markets: Record<string, MarketRegulation>;
};

export type EuWeeklyFile = {
  schema: "karburanti.eu-weekly.v1";
  category: "national-reference";
  source_id: "eu-weekly-oil-bulletin";
  methodology: string;
  /** Monday price-collection date stated in the bulletin. */
  weeks: Array<{ as_of: string; countries: Record<string, Partial<Record<"gasoline95" | "diesel" | "lpg", number>>> }>;
};

export type StreamState = {
  /** "ok" covers both an accepted update and a healthy check with nothing new. */
  status: "ok" | "unavailable" | "quarantined" | "invalid" | "disabled";
  /** UTC date the status last changed. Written only on transitions to avoid daily commits. */
  since: string;
  /** Newest accepted publication date for the stream, if any. */
  source_date: string | null;
  detail: string;
};

export type StatusFile = { schema: "karburanti.status.v1"; streams: Record<string, StreamState> };

export type ManifestFile = {
  schema: "karburanti.manifest.v1";
  files: Record<string, { path: string; bytes: number; sha256: string }>;
  legacy: string[];
};

export const OFFICIAL_POLICY = { current_window_days: 30, recheck_max_age_days: 8 } as const;

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/;
const DECIMAL = /^\d{1,4}(\.\d{1,3})?$/;

function fail(message: string): never { throw new Error(`Invalid official record: ${message}`); }

function checkPerLitre(p: PerLitre, where: string) {
  if (!DECIMAL.test(p.amount)) fail(`${where} amount ${p.amount}`);
  if (p.unit !== "L") fail(`${where} unit`);
  const value = Number(p.amount);
  // Native-currency sanity bounds; a ceiling of 0 or a lek value in EUR fails closed.
  if (p.currency === "ALL" && (value < 50 || value > 600)) fail(`${where} ALL/L out of range ${p.amount}`);
  if (p.currency === "EUR" && !(value > 0 && value < 5)) fail(`${where} EUR/L out of range ${p.amount}`);
  if (p.currency !== "ALL" && p.currency !== "EUR") fail(`${where} currency`);
}

function checkVerification(v: Verification) {
  if (v.method !== "official-page-parser" && v.method !== "reviewed-import") fail("verification method");
  if (!INSTANT.test(v.verified_at_utc) || !/^https:\/\//.test(v.evidence_url)) fail("verification evidence");
  if (v.method === "reviewed-import" && !v.reviewer?.trim()) fail("reviewed import without reviewer");
}

export function validateCeiling(d: OfficialCeiling): OfficialCeiling {
  if (d.category !== "official-ceiling" || !d.id || !/^[A-Z]{2}$/.test(d.market)) fail("identity");
  if (!DATE.test(d.decision_date) || !INSTANT.test(d.effective_from)) fail(`${d.id} dates`);
  if (d.expires_at !== null && (!INSTANT.test(d.expires_at) || d.expires_at <= d.effective_from)) fail(`${d.id} expiry`);
  if (!/^https:\/\//.test(d.source_url)) fail(`${d.id} source url`);
  if (!d.prices.length) fail(`${d.id} has no prices`);
  const seen = new Set<string>();
  for (const p of d.prices) {
    const key = `${p.scope}:${p.fuel}`;
    if (seen.has(key)) fail(`${d.id} duplicate ${key}`);
    seen.add(key);
    if (!p.raw_label.trim()) fail(`${d.id} raw label`);
    checkPerLitre(p, `${d.id} ${key}`);
  }
  checkVerification(d.verification);
  return d;
}

export function validateRule(r: MarginRule): MarginRule {
  if (r.category !== "margin-rule" || !r.id || !/^[A-Z]{2}$/.test(r.market)) fail("rule identity");
  if (!INSTANT.test(r.published_at) || (r.effective_from !== null && !INSTANT.test(r.effective_from))) fail(`${r.id} dates`);
  if (r.expires_at !== null && !INSTANT.test(r.expires_at)) fail(`${r.id} expiry`);
  if (!r.margins.length) fail(`${r.id} has no margins`);
  for (const m of r.margins) checkPerLitre(m, `${r.id} ${m.scope}`);
  checkVerification(r.verification);
  return r;
}

export type RegulationStatus = "current" | "unconfirmed" | "expired" | "superseded";

/**
 * A decision with no stated end date is "current" only while our recheck of
 * the authority is recent and the decision itself is recent. Otherwise it is
 * shown as the last published decision, never as today's limit.
 */
export function regulationStatus(
  record: { effective_from: string | null; published_at?: string; expires_at: string | null; superseded_by: string | null },
  checkedOn: string | null,
  now: Date,
  policy: { current_window_days: number; recheck_max_age_days: number } = OFFICIAL_POLICY,
): RegulationStatus {
  if (record.superseded_by) return "superseded";
  if (record.expires_at && now.getTime() >= Date.parse(record.expires_at)) return "expired";
  const day = 86_400_000;
  const start = Date.parse(record.effective_from ?? record.published_at ?? "");
  if (!Number.isFinite(start) || start > now.getTime()) return "unconfirmed";
  if (!checkedOn || now.getTime() - Date.parse(`${checkedOn}T00:00:00Z`) > policy.recheck_max_age_days * day) return "unconfirmed";
  if (now.getTime() - start > policy.current_window_days * day) return "unconfirmed";
  return "current";
}
