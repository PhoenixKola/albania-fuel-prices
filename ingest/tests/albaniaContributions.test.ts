import assert from "node:assert/strict";
import { test } from "node:test";
import { eligibleContributions, reviewContribution, stationRegistry, submitContribution, type AuditEvent } from "../v2/albaniaContributions";

const now = new Date("2026-12-11T10:00:00Z");
const snapshot = {
  metadata: { coverage: "Albania only", source: "OpenStreetMap contributors via Geofabrik Albania extract", license: "https://www.openstreetmap.org/copyright", derivativeDatabaseLicense: "ODbL 1.0", snapshotDate: "2026-10-20" },
  elements: [{ type: "way", id: 1234, tags: { amenity: "fuel" } }],
};
const registry = stationRegistry(snapshot, now);
const report = {
  stationId: "way:1234", country: "AL", grade: "diesel-standard", service: "attended", priceAll: "185.75",
  currency: "ALL", unit: "litre", reporter: "driver-report", provenance: "independent-editor-check",
  observedAt: "2026-12-11T09:30:00.000Z", consent: true,
};
const moderators = new Set(["MAIN-1"]);
const approve = { kind: "approve", moderator: "MAIN-1", id: "proposal-1" };

test("only a current, consented report with exact grade, service, and an AL snapshot ID can be recorded", () => {
  assert.throws(() => stationRegistry({ ...snapshot, elements: [...snapshot.elements, ...snapshot.elements] }, now), /duplicate/);
  for (const changes of [
    { stationId: "node:1234" }, { country: "FR" }, { grade: "" }, { service: "unknown" }, { currency: "EUR" },
    { priceAll: "0" }, { priceAll: 185.75 }, { observedAt: "2026-12-10T09:30:00.000Z" },
    { observedAt: "2026-12-11T10:30:00.000Z" }, { observedAt: "2026-11-31T09:30:00.000Z" },
    { consent: false }, { provenance: "driver-photo" }, { email: "private-value" },
  ]) assert.throws(() => submitContribution({ ...report, ...changes }, "proposal-1", registry, [], now));
  const entry = submitContribution(report, "proposal-1", registry, [], now);
  assert.equal(entry.candidate.priceMinor, 18_575);
  assert.equal(entry.expiresAt, "2026-12-12T09:30:00.000Z");
  assert.throws(() => submitContribution(report, "proposal-2", registry, [entry], now), /Duplicate/);
});

test("manual approval cannot be bypassed by a duplicate, conflict, expired or revoked record", () => {
  const events: AuditEvent[] = [submitContribution(report, approve.id, registry, [], now)];
  assert.deepEqual(eligibleContributions(events, registry, now), []);
  assert.throws(() => reviewContribution(approve, registry, new Set(), events, now), /authorized/);
  events.push(submitContribution({ ...report, priceAll: "187" }, "proposal-2", registry, events, now));
  assert.throws(() => reviewContribution(approve, registry, moderators, events, now), /conflicting/);
  events.push(reviewContribution({ ...approve, id: "proposal-2", kind: "reject", reason: "conflict" }, registry, moderators, events, now));
  assert.throws(() => reviewContribution(approve, registry, moderators, events, new Date("2026-12-12T09:30:00.000Z")), /expired/);
  events.push(reviewContribution(approve, registry, moderators, events, now));
  const eligible = eligibleContributions(events, registry, now);
  assert.equal(eligible[0].reporter, "driver-report");
  assert.doesNotMatch(JSON.stringify(eligible), /moderator|MAIN-1|proposal|consent/);
  assert.deepEqual(eligibleContributions(events, registry, new Date("2026-12-12T10:00:00Z")), []);
  events.push(reviewContribution({ ...approve, kind: "revoke", reason: "correction" }, registry, moderators, events, now));
  assert.deepEqual(eligibleContributions(events, registry, now), []);
});
