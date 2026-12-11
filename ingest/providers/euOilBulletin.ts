import zlib from "zlib";
import { EU27 } from "../markets";

/** Stable "latest prices with taxes" download on the Weekly Oil Bulletin page; its filename date can lag the content. */
export const EU_BULLETIN_PAGE = "https://energy.ec.europa.eu/data-and-analysis/weekly-oil-bulletin_en";

/** Finds the current "Weekly prices with Taxes" workbook link on the bulletin page. */
export function bulletinWorkbookUrl(pageHtml: string): string | null {
  const m = pageHtml.match(/href="(\/document\/download\/[0-9a-f-]+_en\?filename=Weekly%20Oil%20Bulletin%20Weekly%20prices%20with%20Taxes[^"]*\.xlsx)"/i);
  return m ? new URL(m[1].replace(/&amp;/g, "&"), "https://energy.ec.europa.eu").toString() : null;
}

/** Minimal ZIP reader (stored/deflate) for the two XML parts we need; avoids a spreadsheet dependency. */
export function unzipEntries(buf: Buffer, wanted: string[], maxBytes = 5_000_000, encoding: BufferEncoding = "utf8"): Record<string, string> {
  const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (eocd < 0) throw new Error("not a zip archive");
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const out: Record<string, string> = {};
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error("corrupt zip directory");
    const method = buf.readUInt16LE(p + 10);
    const size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extra = buf.readUInt16LE(p + 30);
    const comment = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString("utf8", p + 46, p + 46 + nameLen);
    if (wanted.includes(name)) {
      const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
      const data = buf.subarray(start, start + size);
      if (method !== 0 && method !== 8) throw new Error(`unsupported zip method ${method}`);
      const raw = method === 0 ? data : zlib.inflateRawSync(data, { maxOutputLength: maxBytes });
      if (raw.length > maxBytes) throw new Error("zip entry too large");
      out[name] = raw.toString(encoding);
    }
    p += 46 + nameLen + extra + comment;
  }
  for (const name of wanted) if (!(name in out)) throw new Error(`missing ${name}`);
  return out;
}

const xmlText = (s: string) => s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'");

function sheetCells(sheet: string, strings: string[]) {
  const cells = new Map<string, string>();
  for (const m of sheet.matchAll(/<c r="([A-Z]+\d+)"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
    const v = m[3]?.match(/<v>([\s\S]*?)<\/v>/)?.[1];
    if (v === undefined) continue;
    cells.set(m[1], /t="s"/.test(m[2]) ? strings[Number(v)] ?? "" : v);
  }
  return cells;
}

/** Excel 1900 date serial to ISO date (serials here are well past the 1900 leap-year bug). */
function serialDate(serial: number) {
  return new Date(Date.UTC(1899, 11, 30) + serial * 86_400_000).toISOString().slice(0, 10);
}

/** EUR per 1000 L to EUR/L, rounded half-up to the 0.001 precision used across the app. */
function perLitre(raw: string | undefined): number | undefined {
  if (raw === undefined || raw === "") return undefined;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 100 || n > 5000) return undefined;
  return Math.round(n) / 1000;
}

export type BulletinWeek = { as_of: string; countries: Record<string, Partial<Record<"gasoline95" | "diesel" | "lpg", number>>> };

export function parseBulletinWorkbook(xlsx: Buffer, now = new Date()): BulletinWeek {
  const parts = unzipEntries(xlsx, ["xl/sharedStrings.xml", "xl/worksheets/sheet1.xml"]);
  const strings = [...parts["xl/sharedStrings.xml"].matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => xmlText(m[1]).replace(/\s+/g, " ").trim());
  const cells = sheetCells(parts["xl/worksheets/sheet1.xml"], strings);
  // Header layout check: a column change must fail closed, not shift fuels.
  if (!/Euro-super 95/i.test(cells.get("B1") ?? "") || !/automotive gas oil|Gas oil automobile/i.test(cells.get("C1") ?? "") || !/LPG/i.test(cells.get("G1") ?? "")) throw new Error("bulletin header layout changed");
  if (["B2", "C2", "G2"].some((ref) => cells.get(ref) !== "1000 l")) throw new Error("bulletin unit changed");
  const serial = Number(cells.get("A2"));
  if (!Number.isInteger(serial) || serial < 45000) throw new Error("bulletin date missing");
  const as_of = serialDate(serial);
  if (Date.parse(`${as_of}T00:00:00Z`) > now.getTime() || new Date(`${as_of}T00:00:00Z`).getUTCDay() !== 1) throw new Error(`bulletin date ${as_of} is not a past Monday`);

  const countries: BulletinWeek["countries"] = {};
  for (let row = 3; row <= 40; row++) {
    const name = cells.get(`A${row}`);
    const code = name ? EU27[name] : undefined;
    if (!code) continue;
    const entry: BulletinWeek["countries"][string] = {};
    const g = perLitre(cells.get(`B${row}`)); if (g !== undefined) entry.gasoline95 = g;
    const d = perLitre(cells.get(`C${row}`)); if (d !== undefined) entry.diesel = d;
    const l = perLitre(cells.get(`G${row}`)); if (l !== undefined) entry.lpg = l;
    if (countries[code]) throw new Error(`duplicate bulletin row ${name}`);
    if (Object.keys(entry).length) countries[code] = entry;
  }
  if (Object.keys(countries).length < 25) throw new Error("bulletin lists too few member states");
  return { as_of, countries };
}
