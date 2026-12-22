import { AL_BOARD_CLOSURE, closedAlbaniaNotice } from "../../shared/albaniaBoard";
import type { OfficialCeiling } from "../v2/contracts";
import type { RegionalLead, RegionalNotice } from "../v2/regional";
import type { StreamReport } from "../v2/publish";

/** Review status follows accepted evidence, not a hard-coded date or a presumed successful fetch. */
export function alNoticeHealth(notice: RegionalNotice | undefined, ceilings: OfficialCeiling[], check: StreamReport | undefined, now: Date, lead?: RegionalLead | null): StreamReport {
  const decision = ceilings.filter(row => Date.parse(row.effective_from) <= now.getTime())
    .sort((a, b) => Date.parse(b.effective_from) - Date.parse(a.effective_from))[0];
  const primaryCurrent = decision && (!notice || decision.decision_date >= notice.date);
  const sourceDate = primaryCurrent ? decision.decision_date : notice?.date ?? null;
  if (lead && (!sourceDate || lead.date > sourceDate)) {
    return { id: "al-notices", status: "quarantined", sourceDate,
      detail: "New Albania fuel notice awaiting corroboration.",
      alert: `Albania: corroborate the newer report dated ${lead.date}: ${lead.url}` };
  }
  if (notice?.tier === "reported-pump" && sourceDate === notice.date) {
    return { id: "al-notices", status: "unchanged", sourceDate,
      detail: "The price board closed on " + AL_BOARD_CLOSURE.date + ". Latest entry is a reviewed press report of pump prices." };
  }
  if (closedAlbaniaNotice(sourceDate ?? "", now.toISOString().slice(0, 10))) {
    return { id: "al-notices", status: "disabled", sourceDate, detail: "The price board was closed on " + AL_BOARD_CLOSURE.date + ". Earlier ceilings are historical. " + AL_BOARD_CLOSURE.source };
  }
  if (notice?.tier === "reported-ceiling" && !primaryCurrent) {
    return { id: "al-notices", status: "quarantined", sourceDate,
      detail: "Latest reviewed media report is newer than the accepted primary decision; displayed as a dated report only.",
      alert: `Albania: verify the primary decision for ${notice.date}. Reviewed reports: ${notice.sources.map(source => source.url).join("; ")}` };
  }
  if (!sourceDate || !check || !["updated", "unchanged"].includes(check.status) || check.alert) {
    return { id: "al-notices", status: "unavailable", sourceDate, detail: "Primary decision discovery is incomplete; last dated evidence retained." };
  }
  return { id: "al-notices", status: "unchanged", sourceDate, detail: "Latest dated evidence is backed by a reviewed primary notice." };
}
