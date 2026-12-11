import type { TDict } from "../i18n";
import { statedLocalTime, type MarketOfficialView } from "./official";

/** Date from the decision's own text, never shifted through the device time zone. */
export function officialDate(iso: string, t: TDict) {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return `${d} ${t.monthsShort[m - 1]} ${y}`;
}

/** Pure text model, shared by the view and its tests. */
export function officialText(view: MarketOfficialView, t: TDict) {
  const checked = view.checkedOn ? officialDate(view.checkedOn, t) : "";
  const historical = view.status !== "current";
  const statusLine =
    view.status === "current" ? t.officialInForce(checked) : view.status === "expired" ? t.officialExpired : t.officialUnconfirmed(view.kind);

  if (view.kind === "rule") {
    const retail = view.record.margins.find((m) => m.scope === "retail");
    const wholesale = view.record.margins.find((m) => m.scope === "wholesale");
    if (!retail) return null;
    return {
      title: t.officialRuleTitle,
      statusLine,
      historical,
      figures: [] as Array<{ label: string; value: string }>,
      body: [t.officialRule(officialDate(view.record.published_at, t), t.officialEurPerLitre(retail.amount), wholesale ? t.officialEurPerLitre(wholesale.amount) : null), t.officialRuleMeaning, view.record.temporary ? t.officialTemporary : null].filter(Boolean).join(" "),
      fill: null,
      sourceLabel: t.officialRuleSource,
      sourceUrl: view.record.source_url,
    };
  }

  const retail = view.record.prices.filter((p) => p.scope === "retail" && p.currency === "ALL");
  if (!retail.length) return null;
  const from = statedLocalTime(view.record.effective_from);
  const fuel = (f: string) => (f === "diesel" ? t.officialDiesel : t.officialPetrol);
  return {
    title: t.officialCeilingTitle,
    statusLine,
    historical,
    figures: retail.map((p) => ({ label: fuel(p.fuel), value: `${t.officialAll(Number(p.amount))}/L` })),
    body: [t.officialMeaning, t.officialDecision(view.record.decision_number, officialDate(view.record.decision_date, t), `${officialDate(from.date, t)}${from.time ? ` ${from.time}` : ""}`), historical ? t.officialHistoricalNote : null].filter(Boolean).join(" "),
    fill: view.status === "current" ? t.officialFill(retail.map((p) => `${t.officialAll(Number(p.amount) * 50)} (${fuel(p.fuel).toLowerCase()})`).join(", ")) : null,
    sourceLabel: t.officialCeilingSource,
    sourceUrl: view.record.source_url,
  };
}
