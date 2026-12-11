import { alNoticeHealth } from "../streams/regionalHealth";
import type { OfficialCeiling } from "../v2/contracts";
import assert from "node:assert/strict";
import { test } from "node:test";
import reviewed from "../review/regional.json";
import { mintiDailyLinks, validateRegional } from "../v2/regional";

const day = "2026-12-11";
test("regional evidence keeps native units, optional hour and independent accounts", () => {
  const [al, xk, official] = validateRegional(reviewed, day);
  assert.equal(al.prices.diesel, "185");
  assert.equal(xk.prices.gasoline, "1.34");
  assert.equal(xk.prices.gasoline95, undefined);
  assert.equal(official.tier, "authority-announcement");
  assert.equal(official.daily, true);
  assert.equal(validateRegional([{ ...al, time: undefined }], day)[0].time, undefined);
  assert.throws(() => validateRegional([{ ...al, sources: al.sources.slice(0, 1) }], day));
  assert.throws(() => validateRegional([{ ...al, sources: [al.sources[0], { ...al.sources[1], url: "https://example.test/notice" }] }], day));
  assert.throws(() => validateRegional([al, { ...al, prices: { diesel: "186" } }], day));
  assert.throws(() => validateRegional([{ ...xk, daily: false }], day));
  assert.throws(() => validateRegional([{ ...al, date: "2026-12-12" }], day));
});

test("daily discovery uses the notice URL date and ignores foreign or bogus calendar entries", () => {
  const valid = reviewed[2].sources[0].url;
  const fixture = `<url><loc>${valid}</loc><lastmod>2026-12-12</lastmod></url>
    <a href="${valid}">Duplicate</a><a href="${valid.replace("09-", "39-")}">Bogus date</a>
    <loc>${valid.replace("minti.rks-gov.net", "other.test")}</loc>`;
  assert.deepEqual(mintiDailyLinks(fixture), [{ url: valid, date: "2026-12-09" }]);
});

test("Albania review alert follows the evidence and can recover", () => {
  const al = validateRegional(reviewed, day)[0];
  const now = new Date("2026-12-11T19:00:00Z");
  const check = { id: "al-decisions", status: "updated" as const, detail: "Primary decision accepted", sourceDate: al.date };
  const pending = alNoticeHealth(al, [], check, now);
  assert.equal(pending.status, "quarantined");
  assert.match(pending.alert!, /2026-12-11/);
  const primary = { decision_date: al.date, effective_from: "2026-12-11T14:00:00+01:00" } as OfficialCeiling;
  assert.equal(alNoticeHealth(al, [primary], check, now).status, "unchanged");
  assert.equal(alNoticeHealth(al, [primary], { ...check, status: "unavailable" }, now).status, "unavailable");
  assert.equal(alNoticeHealth(al, [{ ...primary, effective_from: "2026-12-12T14:00:00+01:00" }], check, now).status, "quarantined");
});
