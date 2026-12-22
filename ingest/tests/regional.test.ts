import { alNoticeHealth } from "../streams/regionalHealth";
import type { OfficialCeiling } from "../v2/contracts";
import assert from "node:assert/strict";
import { test } from "node:test";
import reviewed from "./regional.fixture.json";
import { albaniaNoticeLinks, mintiDailyLinks, mintiNoticeImage, validateRegional, type RegionalNotice } from "../v2/regional";

const day = "2026-12-11";
const previous = reviewed.filter(row => row.date <= day);
test("regional evidence keeps native units, optional hour and independent accounts", () => {
  const [al, xk, official] = validateRegional(previous, day);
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
  const valid = previous.find(row => row.date === "2026-12-09")!.sources[0].url;
  const fixture = `<url><loc>${valid}</loc><lastmod>2026-12-12</lastmod></url>
    <a href="${valid}">Duplicate</a><a href="${valid.replace("09-", "39-")}">Bogus date</a>
    <loc>${valid.replace("minti.rks-gov.net", "other.test")}</loc>`;
  assert.deepEqual(mintiDailyLinks(fixture), [{ url: valid, date: "2026-12-09" }]);
});

test("MINTI accepts a bounded, inclusive multi-day notice and validates the heading", () => {
  const url = "https://minti.rks-gov.net/news/cmimet-e-derivateve-te-naftes-per-datat-13-14-12-2026/";
  const image = "https://minti.rks-gov.net/wp-content/uploads/2026/12/notice.jpg";
  const html = `<h1>Fuel prices 13–14.12.2026</h1><meta property="og:image" content="${image}" />`;
  assert.deepEqual(mintiDailyLinks(`<a href="${url}"></a>`), [{ url, date: "2026-12-13", through: "2026-12-14" }]);
  assert.deepEqual(mintiDailyLinks(`<loc>${url.replace("13-14", "14-13")}</loc>`), []);
  assert.equal(mintiNoticeImage(html, "2026-12-13", "2026-12-14"), image);
  assert.equal(mintiNoticeImage(html, "2026-12-13", "2026-12-15"), null);
  assert.ok(validateRegional(reviewed, "2026-12-15").some(row => row.through === "2026-12-14"));
});

test("Albanian agency links are review leads with the dated publisher URL", () => {
  const url = "https://ata.gov.al/2026/12/15/bordi-i-transparences-vendos-cmimet-e-reja-te-karburanteve/";
  const item = `<item><link>${url}</link><title>Bordi i Transparencës vendos çmimet e reja të karburanteve</title></item>`;
  assert.deepEqual(albaniaNoticeLinks(`<rss><channel>${item}</channel></rss>`), [{ url, date: "2026-12-15" }]);
  assert.deepEqual(albaniaNoticeLinks(`<rss><channel>${item.replace("ata.gov.al", "other.test")}</channel></rss>`), []);
  const closure = item.replace(/<title>.*?<\/title>/, "<title>Ibrahimaj: Mbyllet Bordi i Transparences per karburantet, nga janari rreth 30 leke me pak per cdo liter</title>");
  assert.deepEqual(albaniaNoticeLinks(`<rss><channel>${closure}</channel></rss>`), []);
  assert.throws(() => albaniaNoticeLinks("<html>Access denied</html>"));
});

test("Albania review alert follows the evidence and can recover", () => {
  const al = validateRegional(previous, day)[0];
  const now = new Date("2026-12-11T19:00:00Z");
  const check = { id: "al-decisions", status: "updated" as const, detail: "Primary decision accepted", sourceDate: al.date };
  const pending = alNoticeHealth(al, [], check, now);
  assert.equal(pending.status, "quarantined");
  assert.match(pending.alert!, /2026-12-11/);
  const primary = { decision_date: al.date, effective_from: "2026-12-11T14:00:00+01:00" } as OfficialCeiling;
  assert.equal(alNoticeHealth(al, [primary], check, now).status, "unchanged");
  assert.match(alNoticeHealth(al, [primary], check, now, { date: "2026-12-12", url: "https://ata.gov.al/report" }).alert!, /2026-12-12/);
  assert.equal(alNoticeHealth(al, [primary], { ...check, status: "unavailable" }, now).status, "unavailable");
  assert.equal(alNoticeHealth(al, [{ ...primary, effective_from: "2026-12-12T14:00:00+01:00" }], check, now).status, "quarantined");
});

test("Albania ceilings end at the board closure and pump reports start there", () => {
  const row = (date: string, tier: RegionalNotice["tier"]): RegionalNotice => ({ market: "AL", date, tier, daily: false, scope: "retail", currency: "ALL", unit: "L", reviewedOn: date,
    prices: { diesel: "176" }, sources: [{ publisher: "RTSH", url: "https://rtsh.al/a" }, { publisher: "ATA", url: "https://ata.gov.al/b" }] });
  assert.doesNotThrow(() => validateRegional([row("2026-12-18", "reported-pump")], "2026-12-22"));
  assert.throws(() => validateRegional([row("2026-12-17", "reported-pump")], "2026-12-22"));
  assert.throws(() => validateRegional([row("2026-12-18", "reported-ceiling")], "2026-12-22"));
  assert.throws(() => validateRegional([{ ...row("2026-12-18", "reported-pump"), sources: [{ publisher: "RTSH", url: "https://rtsh.al/a" }] }], "2026-12-22"));
});
