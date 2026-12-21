import type { Lang } from "../models/i18n";
import { ANALYSIS_META } from "../generated/analysisMeta";
import { formatDate } from "../utils/localeFormat";

/** Longer text shared by the React pages and the prerendered HTML. */
export type ExplainerSection = { title: string; paragraphs: string[]; bullets?: [string, string][]; closing?: string };

const day = (iso: string, lang: Lang) => iso ? formatDate(iso, lang, { month: "long" }) : "—";

export function methodologyExplainers(lang: Lang): ExplainerSection[] {
  const { weeksObserved: weeks, countriesAnalysed: countries, startDate, endDate } = ANALYSIS_META;
  if (lang === "sq") return [
    { title: "Si e ndërtojmë historikun", paragraphs: [
      `Grafikët dhe ndryshimet përdorin serinë javore të vetë Komisionit: ${weeks} javë, nga ${day(startDate, lang)} deri më ${day(endDate, lang)}, për ${countries} shtete të BE-së. Çdo pikë është leximi i një të hëne, jo çmim ditor.`] },
    { title: "Si llogaritet analiza", paragraphs: ["Çdo shifër e nxjerrë llogaritet nga javët e Komisionit, dhe të njëjtat vlera shfaqen kudo në faqe."], bullets: [
      ["Referenca javore", "çmimi kombëtar me taksa që çdo shtet i BE-së i raportoi Komisionit për të hënën e javës, i kthyer nga euro për 1.000 litra në euro për litër."],
      ["Më e ulëta dhe më e larta", "vlera më e ulët dhe më e lartë javore në serinë e shfaqur për atë shtet dhe karburant."],
      ["Ndryshimi 30- dhe 90-ditor", "diferenca me javën më të re që është të paktën 30 ose 90 ditë më e hershme. Tabela e emërton atë javë dhe nuk tregon asgjë kur seria është e shkurtër."],
      ["Mesatarja dhe renditja e BE-27", "llogariten vetëm nga shtetet e raportuara për të njëjtën javë. Krahasimet mes javëve përdorin vetëm shtetet e raportuara në të dyja."],
    ], closing: "Tregjet jashtë buletinit nuk marrin një shifër të vlerësuar. Për Shqipërinë dhe Kosovën tregojmë njoftimet me datën dhe burimin e tyre." },
    { title: "Llojet e karburantit dhe kufizimet", paragraphs: [
      "Benzina 95, nafta dhe LPG shfaqen vetëm kur burimi jep një vlerë. Vlerat që mungojnë nuk hamendësohen.",
      "Ofertat e pikave dhe ndryshimet brenda një shteti nuk hyjnë në një mesatare kombëtare, ndaj kontrollo çmimin në pompë para se të vendosësh."] },
  ];
  return [
    { title: "How we build the history", paragraphs: [
      `Charts and changes use the Commission's own weekly series: ${weeks} weeks, from ${day(startDate, lang)} to ${day(endDate, lang)}, for ${countries} EU member states. Each point is a Monday reading, not a daily price.`] },
    { title: "How the analysis is calculated", paragraphs: ["Every derived figure is calculated from the Commission weeks, and the same values appear everywhere on the site."], bullets: [
      ["Weekly reference", "the national price including taxes that each EU member state reported to the Commission for the Monday of the week, converted from EUR per 1,000 litres to EUR per litre."],
      ["Series low and high", "the lowest and highest weekly value in the series shown for that country and fuel."],
      ["30- and 90-day change", "the difference against the newest week that is at least 30 or 90 days earlier. The table names that week, and shows nothing if the series is too short."],
      ["EU-27 average and ranking", "calculated only from member states reported for the same week. Comparisons between weeks use only member states reported in both."],
    ], closing: "Markets outside the bulletin never get an estimated figure. For Albania and Kosovo we show price notices with their own date and source." },
    { title: "Fuel types and limitations", paragraphs: [
      "Petrol 95, diesel and LPG are shown only when the source gives a value. Missing values are never guessed.",
      "Station offers and differences inside a country are not part of a national average, so check the pump price before you decide."] },
  ];
}

type RankingsExplainer = { sections: ExplainerSection[]; related: string; links: [string, string, string][] };

export const RANKINGS_EXPLAINERS: Record<Lang, RankingsExplainer> = {
  en: {
    sections: [
      { title: "How the ranking is calculated", paragraphs: [
        "The ranking uses national prices including taxes, from the same week of the European Commission's bulletin, in EUR per litre. The cheapest country comes first.",
        "A country without a price for the selected fuel is left out of that ranking, so petrol, diesel and LPG can show a different number of countries."] },
      { title: "Why the ranking changes", paragraphs: [
        "Prices follow oil and refined-product markets, but not at the same speed everywhere. A tax change or a price cap can move one country up or down within a week, and exchange rates move the euro figure for countries with their own currency.",
        "The figures show the final price only. They cannot tell how much of a change came from tax, transport or the station's margin."] },
      { title: "Why Albania and Kosovo are not ranked", paragraphs: [
        "The bulletin covers EU member states only. Albania's last price ceilings and Kosovo's ministry notices measure something different, so they stay on their own pages."] },
    ],
    related: "Related tools and guides",
    links: [["/compare", "Compare countries", "pick your own list"], ["/europe-fuel-comparison", "Why prices differ across Europe", "tax, transport and currency"], ["/how-fuel-prices-work", "How fuel prices work", "from crude oil to the pump"], ["/methodology", "Methodology", "sources and calculations"]],
  },
  sq: {
    sections: [
      { title: "Si llogaritet renditja", paragraphs: [
        "Renditja përdor çmimet kombëtare me taksa, nga e njëjta javë e buletinit të Komisionit Evropian, në euro për litër. Shteti më i lirë del i pari.",
        "Një shtet pa çmim për karburantin e zgjedhur nuk hyn në atë renditje, ndaj benzina, nafta dhe LPG mund të tregojnë numër të ndryshëm shtetesh."] },
      { title: "Pse ndryshon renditja", paragraphs: [
        "Çmimet ndjekin tregjet e naftës dhe të produkteve të rafinuara, por jo kudo me të njëjtën shpejtësi. Një ndryshim takse ose një kufi çmimi mund ta lëvizë një shtet brenda një jave, dhe kursi i këmbimit e ndryshon shifrën në euro për shtetet me monedhën e tyre.",
        "Shifrat tregojnë vetëm çmimin përfundimtar. Ato nuk tregojnë sa nga ndryshimi erdhi nga taksat, transporti ose marzhi i pikës."] },
      { title: "Pse nuk renditen Shqipëria dhe Kosova", paragraphs: [
        "Buletini mbulon vetëm shtetet e BE-së. Tavanet e fundit të Shqipërisë dhe njoftimet e ministrisë në Kosovë matin diçka tjetër, ndaj qëndrojnë në faqet e tyre."] },
    ],
    related: "Mjete dhe udhëzues",
    links: [["/compare", "Krahaso shtetet", "zgjidh listën tënde"], ["/europe-fuel-comparison", "Pse ndryshojnë çmimet në Evropë", "taksat, transporti dhe monedha"], ["/how-fuel-prices-work", "Si formohen çmimet", "nga nafta bruto te pompa"], ["/methodology", "Metodologjia", "burimet dhe llogaritjet"]],
  },
};
