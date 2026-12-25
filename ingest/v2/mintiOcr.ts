import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { createWorker, PSM } from "tesseract.js";
import { mintiDailyLinks, mintiNoticeImage, validateRegional, type RegionalLead, type RegionalNotice } from "./regional";

const require = createRequire(import.meta.url);
type Word = { text: string; confidence: number; x: number; y: number; width: number; height: number };
type Reading = { text: string; tsv: string };
export type MintiReading = { layout: Reading; prices: Reading; date?: Reading; time?: Reading; unitChecks?: Reading[] };

function words(reading: Reading): Word[] {
  return reading.tsv.split("\n").flatMap(line => {
    const fields = line.split("\t");
    if (fields[0] !== "5" || !fields[11]?.trim()) return [];
    return [{ text: fields[11], confidence: Number(fields[10]), x: Number(fields[6]), y: Number(fields[7]), width: Number(fields[8]), height: Number(fields[9]) }];
  });
}

function normalized(text: string) {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

const timeLine = /cmimet hyjne ne fuqi ne ora ([0-2]\d:[0-5]\d)(?!\d)/;
const fuelLabels = [/^nafta$/, /^benzina$/, /^ga[sz]i$/];
function extract(reading: MintiReading) {
  const text = normalized(reading.layout.text).replace(/\s+/g, " ");
  if (!text.includes("republika e kosoves") || !text.includes("njoftim") || !text.includes("minti") || !/cmimet maksimale/.test(text)) throw new Error("Unknown MINTI notice template");
  // The whole-page pass can drop a digit, so the time line is also read on its own. Two readable values must agree.
  const times = new Set([text, normalized(reading.time?.text ?? "").replace(/\s+/g, " ")].flatMap(source => source.match(timeLine)?.[1] ?? []));
  if (times.size > 1) throw new Error("MINTI effective time readings disagree");
  const [time] = times;
  if (!time || Number(time.slice(0, 2)) > 23) throw new Error("MINTI effective time is unreadable");
  const labels = fuelLabels.map(pattern => {
    const hits = words(reading.layout).filter(word => word.confidence >= 80 && pattern.test(normalized(word.text)));
    if (hits.length !== 1) throw new Error("Missing or ambiguous MINTI fuel label");
    return hits[0];
  });
  const priceWords = words(reading.prices);
  const numeric = priceWords.filter(word => /^\d[.,]\d{2}$/.test(word.text)).sort((a,b) => a.y-b.y);
  if (numeric.length !== 3 || numeric.some(word => word.confidence < 85)) throw new Error("MINTI prices are unreadable or ambiguous");
  const units = numeric.map((word, i) => {
    const label = labels[i];
    if (word.x <= label.x + label.width || Math.abs(word.y + word.height / 2 - label.y - label.height / 2) > Math.max(word.height, label.height)) throw new Error("MINTI price does not align with its fuel label");
    const unit = priceWords.find(unit => unit.x > word.x && Math.abs(unit.y + unit.height / 2 - word.y - word.height / 2) <= word.height && normalized(unit.text).includes("liter"));
    const extra = reading.unitChecks?.[i];
    const checked = extra ? words(extra) : [];
    const agrees = checked.some(candidate => candidate.text === word.text && candidate.confidence >= 85);
    const verified = agrees && checked.some(candidate => candidate.text.includes("\u20ac") && normalized(candidate.text).includes("liter"));
    return !!(unit?.text.includes("\u20ac") || verified);
  });
  return { time, amounts: numeric.map(word => word.text.replace(",", ".")), units };
}

/** OCR only supplies facts when two model passes agree and the dated image agrees with its official page. */
export function validateMintiReadings(lead: RegionalLead, first: MintiReading, second: MintiReading) {
  const [year,month,day] = lead.date.split("-");
  const expected = (lead.through ? day + "-" + lead.through.slice(-2) : day) + "/" + month + "/" + year;
  const matches = (reading: Reading | undefined, texts: string[], confidence: number) => {
    const found = reading ? words(reading) : [];
    return found.length === 1 && texts.includes(found[0].text) && found[0].confidence >= confidence;
  };
  // A slightly weaker date needs the second model to read the same digits; that model reads the slashes as 1.
  if (!matches(first.date, [expected], 75) &&
    !(matches(first.date, [expected], 60) && matches(second.date, [expected, expected.replaceAll("/", "1")], 80))) throw new Error("MINTI image date does not match announcement");
  const a = extract(first), b = extract(second);
  if (a.time !== b.time || a.amounts.some((value,i) => value !== b.amounts[i]) || a.units.some((value,i) => !value && !b.units[i])) throw new Error("MINTI OCR passes disagree on prices, currency or time");
  return { time: a.time, prices: { diesel: a.amounts[0], gasoline: a.amounts[1], gas: a.amounts[2] } };
}

async function readImage(bytes: Buffer, lang: "eng" | "sqi"): Promise<MintiReading> {
  const model = require("@tesseract.js-data/" + lang) as { langPath: string };
  const worker = await createWorker(lang, 1, { langPath: model.langPath + "_best_int", cacheMethod: "none" });
  try {
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
    const layout = (await worker.recognize(bytes, {}, { text: true, tsv: true })).data;
    const dimensions = layout.tsv?.split("\n").find(line => line.startsWith("1\t"))?.split("\t");
    const width = Number(dimensions?.[8]), height = Number(dimensions?.[9]);
    if (width < 800 || height < 700 || width > 2400 || height > 2400 || Math.abs(width / height - 1.067) > 0.035) throw new Error("Unsupported MINTI image dimensions");
    const rect = (x: number, y: number, w: number, h: number) => ({ left: Math.floor(width*x), top: Math.floor(height*y), width: Math.floor(width*w), height: Math.floor(height*h) });
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
    const prices = (await worker.recognize(bytes, { rectangle: rect(.60,.47,.30,.28) }, { text: true, tsv: true })).data;
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_LINE });
    const date = (await worker.recognize(bytes, { rectangle: rect(.442,.412,.25,.046) }, { text: true, tsv: true })).data;
    const time = (await worker.recognize(bytes, { rectangle: rect(.30,.79,.43,.045) }, { text: true, tsv: true })).data;
    const unitChecks: Reading[] = [];
    if (lang === "eng") {
      for (const y of [.491,.585,.678]) {
        const unit = (await worker.recognize(bytes, { rectangle: rect(.665,y,.21,.061) }, { text: true, tsv: true })).data;
        unitChecks.push({ text: unit.text, tsv: unit.tsv ?? "" });
      }
    }
    return { layout: { text: layout.text, tsv: layout.tsv ?? "" }, prices: { text: prices.text, tsv: prices.tsv ?? "" }, date: { text: date.text, tsv: date.tsv ?? "" }, time: { text: time.text, tsv: time.tsv ?? "" }, unitChecks };
  } finally {
    await worker.terminate();
  }
}

export async function recognizeMinti(bytes: Buffer, lead: RegionalLead) {
  if (bytes.length > 5_000_000 || !(bytes.subarray(0,3).toString("hex") === "ffd8ff" || bytes.subarray(0,8).toString("hex") === "89504e470d0a1a0a")) throw new Error("Unsupported or oversized MINTI image");
  const first = await readImage(bytes,"eng");
  const second = await readImage(bytes,"sqi");
  return validateMintiReadings(lead, first, second);
}

export async function importMintiNotice(lead: RegionalLead, today: string, fetchText: (url: string) => Promise<string>, fetchBuffer: (url: string) => Promise<Buffer>, recognize = recognizeMinti): Promise<RegionalNotice> {
  // The official Albanian template is the only supported automatic format.
  if (!/^https:\/\/minti\.rks-gov\.net\/news\/cmimet-e-derivateve-te-naftes[a-z-]*-\d{1,2}(?:-\d{1,2})?-\d{2}-\d{4}\/?$/.test(lead.url)) throw new Error("Unsupported MINTI announcement language or URL");
  const datedLink = mintiDailyLinks(`<loc>${lead.url}</loc>`)[0];
  if (!datedLink || datedLink.date !== lead.date || datedLink.through !== lead.through) throw new Error("MINTI dated URL does not match the selected period");
  const url = mintiNoticeImage(await fetchText(lead.url), lead.date, lead.through);
  if (!url) throw new Error("MINTI dated page or document missing");
  const bytes = await fetchBuffer(url);
  const result = await recognize(bytes, lead);
  const notice: RegionalNotice = {
    market: "XK", date: lead.date, ...(lead.through && { through: lead.through }),
    tier: "authority-announcement", daily: true, scope: "retail", currency: "EUR", unit: "L",
    reviewedOn: today, time: result.time, prices: result.prices,
    sources: [{ publisher: "MINTI", url: lead.url }],
    document: { url, sha256: createHash("sha256").update(bytes).digest("hex"), method: "ocr-validated" },
  };
  return validateRegional([notice],today)[0];
}

/** Manual records win over automatic records for the same effective date. Keep both markets' recent history. */
export function mergeRegionalNotices(manual: RegionalNotice[], published: RegionalNotice[], today: string) {
  const auto = published.filter(row => row.document?.method === "ocr-validated" && !manual.some(entry => entry.market === row.market && entry.date === row.date));
  const combined = [...manual, ...auto].sort((a,b) => b.date.localeCompare(a.date));
  const al = combined.filter(row => row.market === "AL");
  const xk = combined.filter(row => row.market === "XK");
  // Keep room for both markets, and never let growing image history drop today's notice.
  return validateRegional([...al.slice(0,30), ...xk.slice(0,30)],today);
}
