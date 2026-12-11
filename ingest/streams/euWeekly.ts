import { EU_BULLETIN_PAGE, bulletinWorkbookUrl, parseBulletinWorkbook } from "../providers/euOilBulletin";
import type { EuWeeklyFile } from "../v2/contracts";
import type { StreamOutcome } from "./official";

const KEEP_WEEKS = 12;

export const EU_METHODOLOGY = "European Commission Weekly Oil Bulletin, consumer prices including taxes reported by each member state for the Monday of the week, converted from EUR per 1000 L to EUR/L (÷1000, rounded to 0.001). A separate series: it is not merged with the aggregator reference in data/latest.json.";

export async function runEuWeekly(
  previous: EuWeeklyFile | undefined,
  fetchText: (url: string) => Promise<string>,
  fetchBuffer: (url: string) => Promise<Buffer>,
  now: Date,
): Promise<{ file: EuWeeklyFile | undefined; outcome: StreamOutcome }> {
  const latest = previous?.weeks[0];
  try {
    const url = bulletinWorkbookUrl(await fetchText(EU_BULLETIN_PAGE));
    if (!url) throw new Error("prices-with-taxes workbook link not found");
    const week = parseBulletinWorkbook(await fetchBuffer(url), now);
    if (latest && week.as_of < latest.as_of) {
      return { file: previous, outcome: { status: "unchanged", detail: `Download is week ${week.as_of}, older than accepted ${latest.as_of}.`, sourceDate: latest.as_of } };
    }
    if (latest && week.as_of === latest.as_of) {
      if (JSON.stringify(week.countries) === JSON.stringify(latest.countries)) return { file: previous, outcome: { status: "unchanged", detail: `Week ${week.as_of} unchanged.`, sourceDate: week.as_of } };
      return { file: previous, outcome: { status: "quarantined", detail: `Week ${week.as_of} values changed without a new date; accepted week kept.`, sourceDate: latest.as_of, alert: `EU Weekly Oil Bulletin week ${week.as_of} was republished with different values. The accepted week was kept; review the bulletin before accepting a revision.` } };
    }
    const file: EuWeeklyFile = {
      schema: "karburanti.eu-weekly.v1",
      category: "national-reference",
      source_id: "eu-weekly-oil-bulletin",
      methodology: EU_METHODOLOGY,
      weeks: [week, ...(previous?.weeks ?? [])].slice(0, KEEP_WEEKS),
    };
    return { file, outcome: { status: "updated", detail: `Accepted week ${week.as_of} (${Object.keys(week.countries).length} member states).`, sourceDate: week.as_of } };
  } catch (error) {
    return { file: previous, outcome: { status: "unavailable", detail: `EU Weekly Oil Bulletin unavailable: ${error instanceof Error ? error.message : String(error)}`, sourceDate: latest?.as_of ?? null } };
  }
}
