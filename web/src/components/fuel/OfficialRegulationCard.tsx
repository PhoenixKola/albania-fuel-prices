import SharePriceButton from "../content/SharePriceButton";
import { publicSite } from "../../../../shared/priceShare";
import { formatMarketDate } from "../../models/marketDate";
import { sqDate } from "../../config/localizedAlbania";
import { marketOfficial, statedLocalTime, type MarketOfficialView, type RegulationStatus } from "../../models/official";

type Lang = "en" | "sq";

const COPY = {
  en: {
    ceilingTitle: "Official price ceiling",
    ruleTitle: "Official margin rule",
    status: { current: (d: string) => `In force · checked ${d}`, unconfirmed: "Last published decision · validity not confirmed", expired: "Expired decision", superseded: "Superseded decision" } as Record<RegulationStatus, string | ((d: string) => string)>,
    ruleStatus: { current: (d: string) => `In force · checked ${d}`, unconfirmed: "Last published rule · validity not confirmed", expired: "Expired rule", superseded: "Superseded rule" } as Record<RegulationStatus, string | ((d: string) => string)>,
    fuel: { diesel: "Diesel", gasoline: "Petrol", gasoline95: "Petrol 95", lpg: "LPG" },
    unit: "ALL/L",
    meaning: "Maximum allowed retail price, not a guaranteed station price.",
    decision: (nr: string, date: string, from: string) => `Transparency Board decision no. ${nr} of ${date}, effective ${from}.`,
    unconfirmed: "This is the latest decision we could verify from the official source, but we cannot confirm it is still in force; a newer decision may have replaced it. It is shown only as a dated historical record, not today's price.",
    fill: (parts: string) => `A 50 L fill at the ceiling costs at most ${parts}.`,
    ceilingSource: "Albanian Customs notice",
    rule: (date: string, retail: string, wholesale: string | null) => `Since ${date}, MINTI limits margins on transport fuels: retail prices may be at most ${retail} above the average supply price${wholesale ? `, wholesale at most ${wholesale}` : ""}.`,
    ruleMeaning: "That supply price is not published, so this rule is not a pump price and we do not turn it into one.",
    temporary: "Announced as a temporary measure.",
    ruleSource: "MINTI announcement",
    at: "at",
  },
  sq: {
    ceilingTitle: "Çmimi tavan zyrtar",
    ruleTitle: "Rregulli zyrtar i marzhit",
    status: { current: (d: string) => `Në fuqi · kontrolluar më ${d}`, unconfirmed: "Vendimi i fundit i publikuar · vlefshmëria e pakonfirmuar", expired: "Vendim i skaduar", superseded: "Vendim i zëvendësuar" } as Record<RegulationStatus, string | ((d: string) => string)>,
    ruleStatus: { current: (d: string) => `Në fuqi · kontrolluar më ${d}`, unconfirmed: "Rregulli i fundit i publikuar · vlefshmëria e pakonfirmuar", expired: "Rregull i skaduar", superseded: "Rregull i zëvendësuar" } as Record<RegulationStatus, string | ((d: string) => string)>,
    fuel: { diesel: "Nafta", gasoline: "Benzina", gasoline95: "Benzina 95", lpg: "Gazi LPG" },
    unit: "lekë/L",
    meaning: "Çmimi maksimal i lejuar me pakicë, jo çmim i garantuar në stacion.",
    decision: (nr: string, date: string, from: string) => `Vendimi nr. ${nr} i Bordit të Transparencës, datë ${date}, në fuqi nga ${from}.`,
    unconfirmed: "Ky është vendimi i fundit që mund të verifikonim nga burimi zyrtar, por nuk mund të konfirmojmë që është ende në fuqi; mund të jetë zëvendësuar nga një vendim më i ri. Paraqitet vetëm si regjistrim historik i datuar, jo si çmimi i sotëm.",
    fill: (parts: string) => `Një furnizim prej 50 L me çmimin tavan kushton jo më shumë se ${parts}.`,
    ceilingSource: "Njoftimi i Doganave",
    rule: (date: string, retail: string, wholesale: string | null) => `Që nga ${date}, MINTI kufizon marzhin për karburantet e transportit: çmimi me pakicë mund të jetë deri në ${retail} mbi çmimin mesatar të furnizimit${wholesale ? `, me shumicë deri në ${wholesale}` : ""}.`,
    ruleMeaning: "Ky çmim furnizimi nuk publikohet, prandaj rregulli nuk është çmim në pompë dhe nuk e kthejmë në një të tillë.",
    temporary: "Shpallur si masë e përkohshme.",
    ruleSource: "Njoftimi i MINTI",
    at: "ora",
  },
} as const;

// Browsers often lack Albanian locale data, so SQ formatting is explicit to keep static HTML and hydration identical.
function num(n: number, lang: Lang, fraction = 0) {
  const en = n.toLocaleString("en-US", { minimumFractionDigits: fraction, maximumFractionDigits: Math.max(fraction, 3) });
  return lang === "sq" ? en.replace(/,/g, "\u00a0").replace(".", ",") : en;
}

function day(iso: string, lang: Lang, month: "short" | "long" = "long") {
  return lang === "sq" ? sqDate(iso) : formatMarketDate(iso, lang, month);
}

function statusText(map: Record<RegulationStatus, string | ((d: string) => string)>, status: RegulationStatus, checked: string) {
  const entry = map[status];
  return typeof entry === "function" ? entry(checked) : entry;
}

function eurPerLitre(amount: string, lang: Lang) {
  const n = num(Number(amount), lang, 2);
  return lang === "sq" ? `${n} €/L` : `€${n}/L`;
}

export function OfficialRegulationView({ view, lang }: { view: MarketOfficialView; lang: Lang }) {
  const c = COPY[lang];
  const checked = view.checkedOn ? day(view.checkedOn, lang, "short") : "";
  const historical = view.status !== "current";

  if (view.kind === "rule") {
    const rule = view.record;
    const retail = rule.margins.find((m) => m.scope === "retail");
    const wholesale = rule.margins.find((m) => m.scope === "wholesale");
    if (!retail) return null;
    return (
      <aside className={`officialModule${historical ? " isHistorical" : ""}`} aria-label={c.ruleTitle} data-official-status={view.status}>
        <div className="officialModuleHead"><b>{c.ruleTitle}</b><span className="officialModuleStatus">{statusText(c.ruleStatus, view.status, checked)}</span></div>
        <p>{c.rule(day(rule.published_at.slice(0, 10), lang), eurPerLitre(retail.amount, lang), wholesale ? eurPerLitre(wholesale.amount, lang) : null)} {c.ruleMeaning}{rule.temporary ? ` ${c.temporary}` : ""}</p>
        <p className="officialModuleSource"><a href={rule.source_url} target="_blank" rel="noopener noreferrer">{c.ruleSource}</a></p>
      </aside>
    );
  }

  const decision = view.record;
  const retail = decision.prices.filter((p) => p.scope === "retail" && p.currency === "ALL");
  if (!retail.length) return null;
  const from = statedLocalTime(decision.effective_from);
  const fromLabel = `${day(from.date, lang)}${from.time ? `, ${c.at} ${from.time}` : ""}`;
  const amount = (n: number) => `${num(n, lang)} ${c.unit.replace("/L", "")}`;
  return (
    <aside className={`officialModule${historical ? " isHistorical" : ""}`} aria-label={c.ceilingTitle} data-official-status={view.status}>
      <div className="officialModuleHead"><b>{c.ceilingTitle}</b><span className="officialModuleStatus">{statusText(c.status, view.status, checked)}</span></div>
      <dl className="officialModuleFigures">
        {retail.map((p) => <div key={p.fuel}><dt>{c.fuel[p.fuel]}</dt><dd>{num(Number(p.amount), lang)} <small>{c.unit}</small></dd></div>)}
      </dl>
      <p>{c.meaning} {c.decision(decision.decision_number, day(decision.decision_date, lang), fromLabel)}{historical ? ` ${c.unconfirmed}` : ""}</p>
      {view.status === "current" ? <p>{c.fill(retail.map((p) => `${amount(Number(p.amount) * 50)} (${c.fuel[p.fuel].toLowerCase()})`).join(", "))}</p> : null}
      {view.status === "current" && retail.length > 0 ? <SharePriceButton lang={lang} text={[
        lang === "sq" ? "Çmimi tavan zyrtar në Shqipëri" : "Official retail ceiling in Albania",
        c.decision(decision.decision_number, decision.decision_date, decision.effective_from),
        ...retail.map(p => `${c.fuel[p.fuel]}: ${p.amount} ALL/L`), c.meaning,
        decision.source_url, publicSite + (lang === "sq" ? "/sq/cmimet-e-karburanteve-ne-shqiperi" : "/fuel-prices/albania"),
      ].join("\n")} /> : null}
      <p className="officialModuleSource"><a href={decision.source_url} target="_blank" rel="noopener noreferrer">{c.ceilingSource}</a></p>
    </aside>
  );
}

export default function OfficialRegulationCard({ market, lang, now }: { market: "AL" | "XK"; lang: Lang; now?: Date }) {
  const view = marketOfficial(market, now ?? new Date());
  return view ? <OfficialRegulationView view={view} lang={lang} /> : null;
}
