const HOUR = 3_600_000;
const grades = ["gasoline-95", "diesel-standard", "lpg-autogas"] as const;
const services = ["self-service", "attended"] as const;
const reporters = ["operator-attested", "driver-report", "editor-verified"] as const;
const evidenceByReporter = {
  "operator-attested": "operator-confirmation",
  "driver-report": "independent-editor-check",
  "editor-verified": "editor-observation",
} as const;
const reasons = ["duplicate", "conflict", "insufficient-evidence", "correction", "withdrawn", "wrong-station"] as const;
const moderators = /^[A-Z]{2,8}-[0-9]{1,3}$/;
const stationIds = /^(node|way|relation):[1-9][0-9]{0,14}$/;

type Candidate = {
  category: "station-contribution";
  stationId: string;
  country: "AL";
  grade: typeof grades[number];
  service: typeof services[number];
  priceMinor: number;
  currency: "ALL";
  unit: "litre";
  observedAt: string;
  reporter: typeof reporters[number];
  provenance: typeof evidenceByReporter[keyof typeof evidenceByReporter];
  consent: true;
};
type Submission = { kind: "submit"; id: string; at: string; expiresAt: string; snapshotDate: string; candidate: Candidate };
type Review =
  | { kind: "approve"; id: string; at: string; moderator: string }
  | { kind: "reject" | "revoke"; id: string; at: string; moderator: string; reason: typeof reasons[number] };
export type AuditEvent = Submission | Review;

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Expected an object.");
  return value as Record<string, unknown>;
}

function fields(value: unknown, allowed: string) {
  const obj = record(value);
  const keys = allowed.split(" ");
  if (Object.keys(obj).length !== keys.length || keys.some(key => !Object.hasOwn(obj, key))) throw new Error("Unexpected or missing fields.");
  return obj;
}

function oneOf<T extends string>(v: unknown, options: readonly T[]): T {
  const match = options.find(option => option === v);
  if (!match) throw new Error("Unsupported field value.");
  return match;
}

function instant(value: unknown): string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)) throw new Error("Use UTC ISO timestamps with seconds and milliseconds.");
  const date = new Date(value);
  if (!Number.isFinite(+date) || date.toISOString() !== value) throw new Error("Invalid calendar timestamp.");
  return value;
}

export function stationRegistry(input: unknown, now = new Date()) {
  const snapshot = record(input);
  const metadata = record(snapshot.metadata);
  if (metadata.coverage !== "Albania only" || metadata.source !== "OpenStreetMap contributors via Geofabrik Albania extract" ||
    metadata.license !== "https://www.openstreetmap.org/copyright" || metadata.derivativeDatabaseLicense !== "ODbL 1.0") {
    throw new Error("Provide the owner-reviewed Albania OSM snapshot export.");
  }
  if (typeof metadata.snapshotDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(metadata.snapshotDate)) throw new Error("Snapshot date missing.");
  const snapshotDate = metadata.snapshotDate;
  if (Date.parse(instant(`${snapshotDate}T00:00:00.000Z`)) > +now) throw new Error("Snapshot date is in the future.");
  if (!Array.isArray(snapshot.elements) || !snapshot.elements.length || snapshot.elements.length > 10_000) throw new Error("Invalid station registry.");
  const ids = new Set<string>();
  for (const element of snapshot.elements) {
    const row = record(element);
    if (typeof row.type !== "string" || typeof row.id !== "number" || !Number.isSafeInteger(row.id)) throw new Error("Invalid station identifier.");
    const id = `${row.type}:${row.id}`;
    if (!stationIds.test(id) || ids.has(id) || record(row.tags).amenity !== "fuel") throw new Error("Invalid or duplicate station in registry.");
    ids.add(id);
  }
  return { snapshotDate, ids };
}

function matchKey(c: Candidate) {
  return `${c.stationId}/${c.grade}/${c.service}`;
}

function submissions(events: readonly AuditEvent[]) {
  return events.filter((e): e is Submission => e.kind === "submit");
}

function latestReview(events: readonly AuditEvent[], id: string) {
  return events.slice().reverse().find((e): e is Review => e.id === id && e.kind !== "submit");
}

export function submitContribution(input: unknown, id: string, registry: ReturnType<typeof stationRegistry>, events: readonly AuditEvent[], now = new Date()): Submission {
  const data = fields(input, "stationId country grade service priceAll currency unit observedAt reporter provenance consent");
  if (typeof data.stationId !== "string" || !registry.ids.has(data.stationId) ||
    data.country !== "AL" || data.currency !== "ALL" || data.unit !== "litre" || data.consent !== true) {
    throw new Error("An Albania station ID, ALL per litre and consent are required.");
  }
  if (typeof data.priceAll !== "string" || !/^\d{2,3}(\.\d{1,2})?$/.test(data.priceAll)) throw new Error("Enter the posted decimal price in ALL.");
  const priceMinor = Math.round(Number(data.priceAll) * 100);
  if (priceMinor < 3_000 || priceMinor > 50_000) throw new Error("Price falls outside the pilot's accepted bounds.");
  const observedAt = instant(data.observedAt);
  const reporter = oneOf(data.reporter, reporters);
  const provenance = evidenceByReporter[reporter];
  if (data.provenance !== provenance) throw new Error("Reporter and evidence types do not match.");
  const expires = Date.parse(observedAt) + (reporter === "driver-report" ? 24 : 48) * HOUR;
  if (Date.parse(observedAt) > +now || expires <= +now || Date.parse(observedAt) < Date.parse(registry.snapshotDate)) {
    throw new Error("Observation is expired, future-dated or predates the verified station snapshot.");
  }
  const candidate: Candidate = {
    category: "station-contribution", stationId: data.stationId, country: "AL", grade: oneOf(data.grade, grades),
    service: oneOf(data.service, services), priceMinor, currency: "ALL", unit: "litre", observedAt, reporter, provenance, consent: true,
  };
  const duplicate = submissions(events).some(e => matchKey(e.candidate) === matchKey(candidate) &&
    e.candidate.observedAt === observedAt && e.candidate.priceMinor === priceMinor);
  if (duplicate || events.some(e => e.id === id)) throw new Error("Duplicate contribution.");
  return { kind: "submit", id, at: now.toISOString(), expiresAt: new Date(expires).toISOString(), snapshotDate: registry.snapshotDate, candidate };
}

export function reviewContribution(input: unknown, registry: ReturnType<typeof stationRegistry>, authorized: ReadonlySet<string>, events: readonly AuditEvent[], now = new Date()): Review {
  const kind = oneOf(record(input).kind, ["approve", "reject", "revoke"]);
  const data = fields(input, kind === "approve" ? "id kind moderator" : "id kind moderator reason");
  const moderator = data.moderator;
  if (typeof moderator !== "string" || !moderators.test(moderator) || !authorized.has(moderator)) throw new Error("Reviewer is not authorized.");
  const submission = submissions(events).find(e => e.id === data.id);
  if (!submission || submission.at > now.toISOString()) throw new Error("No reviewable submission.");
  const { id, candidate, expiresAt } = submission;
  const previous = latestReview(events, id);
  const at = now.toISOString();
  if (kind === "revoke") {
    if (previous?.kind !== "approve" || previous.at > at) throw new Error("Only an approved contribution may be revoked.");
    return { kind, id, at, moderator, reason: oneOf(data.reason, reasons) };
  }
  if (previous) throw new Error("Submission already reviewed.");
  if (kind === "reject") return { kind, id, at, moderator, reason: oneOf(data.reason, reasons) };
  if (expiresAt <= at || !registry.ids.has(candidate.stationId)) throw new Error("The contribution is expired or station no longer exists in the reviewed registry.");
  const conflict = submissions(events).some(e => e.id !== id && matchKey(e.candidate) === matchKey(candidate)
    && e.candidate.observedAt === candidate.observedAt && e.candidate.priceMinor !== candidate.priceMinor
    && (latestReview(events, e.id)?.kind === "approve" || (!latestReview(events, e.id) && e.expiresAt > at)));
  if (conflict) throw new Error("Resolve the conflicting observation before approval.");
  return { kind, id, at, moderator };
}

export function eligibleContributions(events: readonly AuditEvent[], registry: ReturnType<typeof stationRegistry>, now = new Date()) {
  const selected = new Map<string, Submission>();
  const at = now.toISOString();
  for (const entry of submissions(events)) {
    if (!events.some(e => e.kind === "approve" && e.id === entry.id && e.at <= at)) continue;
    const key = matchKey(entry.candidate);
    const current = selected.get(key);
    if (!current || current.candidate.observedAt <= entry.candidate.observedAt) selected.set(key, entry);
  }
  return [...selected.values()].flatMap(entry => {
    const review = latestReview(events, entry.id);
    if (entry.expiresAt <= at || review?.kind !== "approve" || review.at > at || !registry.ids.has(entry.candidate.stationId)) return [];
    const { consent: _consent, ...candidate } = entry.candidate;
    return [{ ...candidate, submittedAt: entry.at, approvedAt: review.at, expiresAt: entry.expiresAt }];
  });
}
