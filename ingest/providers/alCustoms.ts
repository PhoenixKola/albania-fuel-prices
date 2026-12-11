import * as cheerio from "cheerio";
import { validateCeiling, type CeilingPrice, type OfficialCeiling } from "../v2/contracts";

export const AL_CUSTOMS_INDEX = "https://www.dogana.gov.al/c/172/njoftime";
const ORIGIN = "https://www.dogana.gov.al/";
const AUTHORITY = "Bordi i Transparencës dhe Kufizimit të Përkohshëm të Çmimeve të Nënprodukteve të Naftës dhe të Gazit";
const PUBLISHER = "Drejtoria e Përgjithshme e Doganave (Albanian Customs Administration)";
const MONTHS = ["janar", "shkurt", "mars", "prill", "maj", "qershor", "korrik", "gusht", "shtator", "tetor", "nentor", "dhjetor"];

export type IndexEntry = { docId: number; url: string; titleDate: string };

/** Board decisions in the Customs notices list; newest document id first. */
export function parseCustomsIndex(html: string): IndexEntry[] {
  const found = new Map<number, IndexEntry>();
  const re = /href="([^"]*\/(\d+)\/vendim-i-bordit-te-transparences-date-(\d{1,2})-([a-z]+)-(\d{4}))"/g;
  for (const m of html.matchAll(re)) {
    const month = MONTHS.indexOf(m[4]) + 1;
    if (!month) continue;
    const docId = Number(m[2]);
    const parsed = new URL(m[1], ORIGIN);
    if (parsed.origin !== new URL(ORIGIN).origin || parsed.username || parsed.password) continue;
    const url = parsed.toString();
    found.set(docId, { docId, url, titleDate: `${m[5]}-${String(month).padStart(2, "0")}-${m[3].padStart(2, "0")}` });
  }
  return [...found.values()].sort((a, b) => b.docId - a.docId);
}

/** UTC offset of Europe/Tirane at a local wall-clock time, e.g. "+02:00". */
export function tiraneOffset(date: string, time: string): string {
  const guess = new Date(`${date}T${time}:00Z`);
  const part = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Tirane", timeZoneName: "longOffset" })
    .formatToParts(guess).find((p) => p.type === "timeZoneName")?.value ?? "";
  const m = part.match(/GMT([+-]\d{2}):?(\d{2})?/);
  if (!m) throw new Error("Europe/Tirane offset unavailable");
  return `${m[1]}:${m[2] ?? "00"}`;
}

function text(html: string) {
  const $ = cheerio.load(html);
  $("script,style").remove();
  return $("body").text().replace(/ /g, " ").replace(/\s+/g, " ").trim();
}

const FUELS: Record<string, CeilingPrice["fuel"]> = { gazoil: "diesel", "benzinë": "gasoline", benzine: "gasoline" };

/**
 * Parses one Board decision page. Anything not matching the exact published
 * structure throws, so an unfamiliar page is quarantined, never guessed.
 */
export function parseCustomsDecision(html: string, url: string, verifiedAt: Date): OfficialCeiling {
  const body = text(html);
  const head = body.match(/vendimin nr\.?\s*(\d{1,3}),?\s*datë\s*(\d{2})\.(\d{2})\.(\d{4})/i);
  if (!head) throw new Error("decision number/date not found");
  const decisionDate = `${head[4]}-${head[3]}-${head[2]}`;
  // Two published wordings: after a recalculation ("…si më poshtë") and the plain form ("këto çmime tavan").
  const approved = body.search(/Bordi ka miratuar (?:çmimet tavan si më poshtë|këto çmime tavan)/i);
  if (approved < 0) throw new Error("approved ceiling list not found");
  const effective = body.match(/Efektet e këtij vendimi fillojnë (?:sot,?\s*)?më (\d{2})\.(\d{2})\.(\d{4}),?\s*ora\s*(\d{1,2}):(\d{2})/i);
  if (!effective) throw new Error("effective time not found");
  const effectiveIndex = body.indexOf(effective[0]);
  const list = body.slice(approved, effectiveIndex);

  const entries = [...list.matchAll(/(Gazoil|Benzinë|Benzine)\s*:\s*(\d{2,3})\s*lekë\s*\/\s*lit[ëe]r/gi)];
  if (entries.length !== 4) throw new Error(`expected 4 ceiling values, found ${entries.length}`);
  const wholesaleAt = list.search(/shumicë/i);
  const retailAt = list.search(/pakicë/i);
  // The Board publishes wholesale first, then retail; labelled pages must agree.
  if ((wholesaleAt >= 0) !== (retailAt >= 0) || (wholesaleAt >= 0 && !(wholesaleAt < (entries[0].index ?? 0) && retailAt > (entries[1].index ?? 0) && retailAt < (entries[2].index ?? 0)))) {
    throw new Error("wholesale/retail order is ambiguous");
  }
  const prices: CeilingPrice[] = entries.map((m, i) => {
    const fuel = FUELS[m[1].toLowerCase()];
    if (!fuel) throw new Error(`unknown fuel label ${m[1]}`);
    return { fuel, raw_label: m[1], scope: i < 2 ? "wholesale" : "retail", amount: m[2], currency: "ALL", unit: "L" };
  });
  for (const fuel of ["diesel", "gasoline"] as const) {
    const w = prices.find((p) => p.scope === "wholesale" && p.fuel === fuel);
    const r = prices.find((p) => p.scope === "retail" && p.fuel === fuel);
    if (!w || !r || Number(r.amount) < Number(w.amount)) throw new Error(`inconsistent ${fuel} ceilings`);
  }

  const validity = body.slice(effectiveIndex, effectiveIndex + 260);
  if (!/deri në një njoftim të dytë/i.test(validity)) throw new Error("validity wording changed; review required");
  const date = `${effective[3]}-${effective[2]}-${effective[1]}`;
  const time = `${effective[4].padStart(2, "0")}:${effective[5]}`;

  return validateCeiling({
    // Numbering may restart with each temporary Board mandate, so the date is part of the id.
    id: `AL-BT-${decisionDate}-${head[1].padStart(3, "0")}`,
    market: "AL",
    category: "official-ceiling",
    authority: AUTHORITY,
    publisher: PUBLISHER,
    decision_number: head[1],
    decision_date: decisionDate,
    source_url: url,
    effective_from: `${date}T${time}:00${tiraneOffset(date, time)}`,
    expires_at: null,
    validity_text: "In force until a further notice adopted at the Board's next meeting.",
    superseded_by: null,
    prices,
    verification: { method: "official-page-parser", verified_at_utc: verifiedAt.toISOString(), evidence_url: url },
  });
}
