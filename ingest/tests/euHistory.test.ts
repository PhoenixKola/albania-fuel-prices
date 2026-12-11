import { test } from "node:test";
import assert from "node:assert/strict";
import zlib from "zlib";
import { EU27 } from "../markets";
import { bulletinHistoryUrl, parseBulletinHistory } from "../providers/euOilBulletin";
import { backfillWeeks, KEEP_WEEKS } from "../streams/euWeekly";

function zip(entries: Record<string, string>): Buffer {
  const locals: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const [name, text] of Object.entries(entries)) {
    const data = Buffer.from(text, "utf8");
    const nameBuf = Buffer.from(name, "utf8");
    const crc = zlib.crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt32LE(crc, 14); local.writeUInt32LE(data.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(nameBuf.length, 26);
    const dir = Buffer.alloc(46);
    dir.writeUInt32LE(0x02014b50, 0); dir.writeUInt32LE(crc, 16); dir.writeUInt32LE(data.length, 20); dir.writeUInt32LE(data.length, 24); dir.writeUInt16LE(nameBuf.length, 28); dir.writeUInt32LE(offset, 42);
    locals.push(local, nameBuf, data);
    central.push(dir, nameBuf);
    offset += 30 + nameBuf.length + data.length;
  }
  const dirBytes = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(Object.keys(entries).length, 8); end.writeUInt16LE(Object.keys(entries).length, 10); end.writeUInt32LE(dirBytes.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, dirBytes, end]);
}

const col = (n: number) => { let s = ""; for (n += 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s; return s; };
const serial = (iso: string) => Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.UTC(1899, 11, 30)) / 86_400_000);

function workbook(weeks: Array<{ date: string; price: (code: string, fuel: string) => number | null }>, unit = "1000 l") {
  const strings: string[] = [];
  const s = (v: string) => { let i = strings.indexOf(v); if (i < 0) { strings.push(v); i = strings.length - 1; } return i; };
  const codes = [...Object.values(EU27), "UK"];
  const fuels = ["euro95", "diesel", "LPG"];
  const header = [`<c r="A1" t="s"><v>${s("Consumer prices")}</v></c>`];
  const units = [`<c r="A3" t="s"><v>${s("Date")}</v></c>`];
  let i = 1;
  for (const code of codes) for (const fuel of fuels) {
    header.push(`<c r="${col(i)}1" t="s"><v>${s(`${code}_price_with_tax_${fuel}`)}</v></c>`);
    units.push(`<c r="${col(i)}3" t="s"><v>${s(unit)}</v></c>`);
    i++;
  }
  const rows = [`<row r="1">${header.join("")}</row>`, `<row r="2"></row>`, `<row r="3">${units.join("")}</row>`];
  weeks.forEach((w, n) => {
    const cells = [`<c r="A${n + 4}"><v>${serial(w.date)}</v></c>`];
    let j = 1;
    for (const code of codes) for (const fuel of fuels) {
      const p = w.price(code, fuel);
      if (p !== null) cells.push(`<c r="${col(j)}${n + 4}"><v>${p}</v></c>`);
      j++;
    }
    rows.push(`<row r="${n + 4}">${cells.join("")}</row>`);
  });
  return zip({
    "xl/workbook.xml": `<workbook><sheets><sheet name="Prices with taxes" sheetId="2" r:id="rId1"/><sheet name="Prices wo taxes" sheetId="3" r:id="rId2"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `<Relationships><Relationship Id="rId2" Target="worksheets/sheet2.xml"/><Relationship Id="rId1" Type="worksheet" Target="worksheets/sheet1.xml"/></Relationships>`,
    "xl/sharedStrings.xml": `<sst>${strings.map((v) => `<si><t>${v}</t></si>`).join("")}</sst>`,
    "xl/worksheets/sheet1.xml": `<worksheet><sheetData>${rows.join("")}</sheetData></worksheet>`,
  });
}

const now = new Date("2026-12-11T06:00:00Z");
const price = (offset: number) => (code: string, fuel: string) => fuel === "LPG" && code === "AT" ? null : 1500 + offset + (fuel === "diesel" ? 200.4 : 0.6);

test("history workbook: EU-27 columns only, EUR per 1000 L to EUR/L, newest first", () => {
  const weeks = parseBulletinHistory(workbook([{ date: "2026-12-07", price: price(0) }, { date: "2026-11-30", price: price(10) }, { date: "2026-11-23", price: price(20) }]), now, 2);
  assert.deepEqual(weeks.map((w) => w.as_of), ["2026-12-07", "2026-11-30"]);
  assert.equal(Object.keys(weeks[0].countries).length, 27);
  assert.equal(weeks[0].countries.UK, undefined, "the pre-Brexit UK column is not an EU-27 member");
  assert.deepEqual(weeks[0].countries.AT, { gasoline95: 1.501, diesel: 1.7 });
  assert.equal(weeks[1].countries.FR?.diesel, 1.71);
});

test("history workbook fails closed on unit, date and order changes", () => {
  assert.throws(() => parseBulletinHistory(workbook([{ date: "2026-12-07", price: price(0) }], "t"), now, 2), /unit/);
  assert.throws(() => parseBulletinHistory(workbook([{ date: "2026-12-08", price: price(0) }]), now, 2), /not a past Monday/);
  assert.throws(() => parseBulletinHistory(workbook([{ date: "2026-12-14", price: price(0) }]), now, 2), /not a past Monday/);
  assert.throws(() => parseBulletinHistory(workbook([{ date: "2026-11-30", price: price(0) }, { date: "2026-12-07", price: price(0) }]), now, 2), /descending/);
  assert.equal(bulletinHistoryUrl(`<a href="/document/download/906e60ca-8b6a-44e7-8589-652854d2fd3f_en?filename=Weekly_Oil_Bulletin_Prices_History_maticni_4web.xlsx">`), "https://energy.ec.europa.eu/document/download/906e60ca-8b6a-44e7-8589-652854d2fd3f_en?filename=Weekly_Oil_Bulletin_Prices_History_maticni_4web.xlsx");
});

test("backfill adds only older weeks and only when every shared week matches exactly", () => {
  const history = parseBulletinHistory(workbook(Array.from({ length: 16 }, (_, n) => ({ date: new Date(Date.UTC(2026, 11, 7) - n * 7 * 86_400_000).toISOString().slice(0, 10), price: price(n) }))), now, KEEP_WEEKS + 2);
  const accepted = [history[0]];
  const filled = backfillWeeks(accepted, history);
  assert.equal(filled.weeks.length, KEEP_WEEKS);
  assert.equal(filled.added, KEEP_WEEKS - 1);
  assert.equal(filled.weeks[0], accepted[0], "the accepted week object is kept, not replaced");
  assert.equal(filled.weeks.at(-1)?.as_of, "2026-09-07", "14 Mondays reach 91 days back");

  const revised = [{ ...history[0], countries: { ...history[0].countries, FR: { gasoline95: 9.999 } } }];
  const skipped = backfillWeeks(revised, history);
  assert.equal(skipped.added, 0);
  assert.match(skipped.note, /differs from accepted week 2026-12-07/);

  assert.equal(backfillWeeks([{ as_of: "2027-01-04", countries: history[0].countries }], history).added, 0, "no overlap, no splice");
});
