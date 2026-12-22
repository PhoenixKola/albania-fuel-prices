import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { AL_BOARD_CLOSURE } from "../shared/albaniaBoard";
import { mintiDailyLinks, mintiNoticeImage, publishers, validateRegional, type RegionalNotice } from "./v2/regional";

type Submission = {
  source?: string; evidence?: string; effective?: string; reviewed?: boolean;
  diesel?: string; petrol?: string; gas?: string; autogas?: boolean;
};

async function download(url: string) {
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("Evidence fetch failed: HTTP " + response.status);
  return Buffer.from(await response.arrayBuffer());
}

export async function submit(input: Submission, existing: RegionalNotice[], today: string, get = download) {
  if (!Object.values(input).some(Boolean)) return null; // Ordinary manual refresh.
  if (input.reviewed !== true || !input.source || !input.evidence || !input.effective || !input.diesel || !input.petrol || !input.gas)
    throw new Error("Review both sources and complete the dated retail fields before publishing.");
  const [date,time,extra] = input.effective.trim().split(/\s+/);
  if (extra) throw new Error("Use YYYY-MM-DD and optional HH:MM.");
  const ministry = new URL(input.source).hostname === "minti.rks-gov.net";
  const row: RegionalNotice = {
    market: ministry ? "XK" : "AL", date, ...(time && {time}),
    tier: ministry ? "authority-announcement" : date >= AL_BOARD_CLOSURE.date ? "reported-pump" : "reported-ceiling", daily: ministry,
    scope: "retail", currency: ministry ? "EUR" : "ALL", unit: "L", reviewedOn: today,
    prices: { diesel: input.diesel, gasoline: input.petrol, [input.autogas ? "lpg" : "gas"]: input.gas },
    sources: (ministry ? [input.source] : [input.source, input.evidence]).map(url => ({
      url, publisher: publishers[new URL(url).hostname as keyof typeof publishers],
    })),
  };
  validateRegional([row], today);
  const previous = existing.filter(item => item.market === row.market);
  if (previous.some(item => item.date >= date)) throw new Error("Only newer dates can be submitted here. Review corrections in version control.");
  if (ministry) {
    const lead = mintiDailyLinks("<loc>" + input.source + "</loc>")[0];
    if (!lead || lead.url !== input.source || lead.date !== date || !time) throw new Error("Check the dated ministry URL and start time.");
    if (lead.through) row.through = lead.through;
    const image = mintiNoticeImage((await get(lead.url)).toString("utf8"), date, lead.through);
    if (!image || image !== input.evidence) throw new Error("The ministry page does not match the reviewed image.");
    const bytes = await get(image);
    if (!(bytes.subarray(0,3).toString("hex") === "ffd8ff" || bytes.subarray(0,8).toString("hex") === "89504e470d0a1a0a"))
      throw new Error("The evidence is not a JPEG or PNG.");
    row.document = {url:image,sha256:createHash("sha256").update(bytes).digest("hex")};
  }
  // Keep a bounded window without letting daily Kosovo updates evict Albania.
  const ordered = validateRegional(existing, today);
  const retained = ordered.filter(item => item.market !== row.market);
  return validateRegional([row, ...ordered.filter(item => item.market === row.market).slice(0, Math.min(29,59-retained.length)), ...retained], today);
}

async function main() {
  const file = new URL("./review/regional.json", import.meta.url);
  const today = new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Tirane",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  const rows = await submit(JSON.parse(process.env.REVIEW_INPUTS || "{}"), JSON.parse(readFileSync(file,"utf8")), today);
  if (rows) writeFileSync(file, JSON.stringify(rows,null,2) + "\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error(error); process.exitCode = 1; });
}
