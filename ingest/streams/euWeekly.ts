import { EU_BULLETIN_PAGE, bulletinHistoryUrl, bulletinWorkbookUrl, parseBulletinHistory, parseBulletinWorkbook, type BulletinWeek } from "../providers/euOilBulletin";
import type { EuWeeklyFile } from "../v2/contracts";
import type { StreamOutcome } from "./official";

/** 14 Mondays span 91 days, enough for a dated 90-calendar-day comparison. */
export const KEEP_WEEKS = 14;

export const EU_METHODOLOGY = "European Commission Weekly Oil Bulletin, consumer prices including taxes reported by each member state for the Monday of the week, converted from EUR per 1000 L to EUR/L (÷1000, rounded to 0.001). A separate series: it is not merged with the aggregator reference in data/latest.json.";

const canonical = (countries: BulletinWeek["countries"]) =>
  JSON.stringify(Object.keys(countries).sort().map((code) => [code, ["gasoline95", "diesel", "lpg"].map((f) => countries[code][f as "diesel"] ?? null)]));

/**
 * Adds weeks older than the oldest accepted one from the Commission's own
 * history workbook. Every week both files share must match exactly, otherwise
 * nothing is added: a revised history is never spliced onto accepted weeks.
 */
export function backfillWeeks(accepted: BulletinWeek[], history: BulletinWeek[], keep = KEEP_WEEKS): { weeks: BulletinWeek[]; added: number; note: string } {
  const byDate = new Map(history.map((w) => [w.as_of, w]));
  const shared = accepted.filter((w) => byDate.has(w.as_of));
  if (!shared.length) return { weeks: accepted, added: 0, note: "history workbook shares no week with the accepted series; backfill skipped" };
  const mismatch = shared.find((w) => canonical(w.countries) !== canonical(byDate.get(w.as_of)!.countries));
  if (mismatch) return { weeks: accepted, added: 0, note: `history workbook differs from accepted week ${mismatch.as_of}; backfill skipped` };
  const oldest = accepted[accepted.length - 1].as_of;
  const older = history.filter((w) => w.as_of < oldest).sort((a, b) => b.as_of.localeCompare(a.as_of));
  const weeks = [...accepted, ...older].slice(0, keep);
  return { weeks, added: weeks.length - accepted.length, note: "" };
}

export async function runEuWeekly(
  previous: EuWeeklyFile | undefined,
  fetchText: (url: string) => Promise<string>,
  fetchBuffer: (url: string) => Promise<Buffer>,
  now: Date,
): Promise<{ file: EuWeeklyFile | undefined; outcome: StreamOutcome }> {
  const latest = previous?.weeks[0];
  try {
    const page = await fetchText(EU_BULLETIN_PAGE);
    const url = bulletinWorkbookUrl(page);
    if (!url) throw new Error("prices-with-taxes workbook link not found");
    const week = parseBulletinWorkbook(await fetchBuffer(url), now);
    if (latest && week.as_of < latest.as_of) {
      return { file: previous, outcome: { status: "unchanged", detail: `Download is week ${week.as_of}, older than accepted ${latest.as_of}.`, sourceDate: latest.as_of } };
    }
    if (latest && week.as_of === latest.as_of && canonical(week.countries) !== canonical(latest.countries)) {
      return { file: previous, outcome: { status: "quarantined", detail: `Week ${week.as_of} values changed without a new date; accepted week kept.`, sourceDate: latest.as_of, alert: `EU Weekly Oil Bulletin week ${week.as_of} was republished with different values. The accepted week was kept; review the bulletin before accepting a revision.` } };
    }
    const isNew = !latest || week.as_of > latest.as_of;
    let weeks = isNew ? [week, ...(previous?.weeks ?? [])].slice(0, KEEP_WEEKS) : previous!.weeks;
    let backfill = "";
    if (weeks.length < KEEP_WEEKS) {
      try {
        const historyUrl = bulletinHistoryUrl(page);
        if (!historyUrl) throw new Error("history workbook link not found");
        const result = backfillWeeks(weeks, parseBulletinHistory(await fetchBuffer(historyUrl), now, KEEP_WEEKS + 2));
        weeks = result.weeks;
        backfill = result.added ? ` Backfilled ${result.added} earlier week(s) from the Commission history workbook.` : ` ${result.note}.`;
      } catch (error) {
        backfill = ` History backfill unavailable: ${error instanceof Error ? error.message : String(error)}.`;
      }
    }
    if (!isNew && weeks === previous!.weeks) {
      return { file: previous, outcome: { status: "unchanged", detail: `Week ${week.as_of} unchanged.${backfill}`, sourceDate: week.as_of } };
    }
    const file: EuWeeklyFile = {
      schema: "karburanti.eu-weekly.v1",
      category: "national-reference",
      source_id: "eu-weekly-oil-bulletin",
      methodology: EU_METHODOLOGY,
      weeks,
    };
    return { file, outcome: { status: "updated", detail: `${isNew ? `Accepted week ${week.as_of} (${Object.keys(week.countries).length} member states).` : `Week ${week.as_of} unchanged.`}${backfill}`, sourceDate: week.as_of } };
  } catch (error) {
    return { file: previous, outcome: { status: "unavailable", alert: `EU import failed. Last accepted week: ${latest?.as_of ?? "none"}. ${error instanceof Error ? error.message : String(error)}`, detail: `EU Weekly Oil Bulletin unavailable: ${error instanceof Error ? error.message : String(error)}`, sourceDate: latest?.as_of ?? null } };
  }
}
