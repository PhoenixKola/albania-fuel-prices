import type { CountryEditorial } from "./countryContent";
import type { LatestEurope, FuelType } from "../models/fuel";
import { compareCountries, comparisonSentence, isValidSourceDate } from "../models/countryComparison";
import { countryLabel } from "../utils/countryLabel";
import { formatDate } from "../utils/localeFormat";
import { litrePrice } from "../utils/money";
import { noticeAnswer } from "./regionalNotices";
import { currencyName, euCountryByName } from "./euCountries";
import { marketAverage, rankableMarkets } from "../models/marketRanking";
import { isUnverifiedMarket } from "../models/marketDate";

const context: Record<string, { en: string; sq: string }> = {
  Albania: { en: "Albania is the reference market for journeys toward Kosovo, Greece, Montenegro and North Macedonia.", sq: "Shqipëria është tregu i referencës për udhëtimet drejt Kosovës, Greqisë, Malit të Zi dhe Maqedonisë së Veriut." },
  Kosovo: { en: "Kosovo uses the euro; the Albania–Kosovo corridor is a useful two-market trip example.", sq: "Kosova përdor euron; korridori Shqipëri–Kosovë është shembull praktik i një udhëtimi mes dy tregjeve." },
  Montenegro: { en: "Montenegro uses the euro and sits on Adriatic routes north of Albania.", sq: "Mali i Zi përdor euron dhe ndodhet në rrugët adriatike në veri të Shqipërisë." },
  "North Macedonia": { en: "North Macedonia is relevant to routes from Albania toward Ohrid and Skopje.", sq: "Maqedonia e Veriut lidhet me rrugët nga Shqipëria drejt Ohrit dhe Shkupit." },
  Greece: { en: "Greece is a common destination south of Albania; petrol and diesel comparisons can point in different directions.", sq: "Greqia është destinacion i zakonshëm në jug të Shqipërisë; krahasimet e benzinës dhe naftës mund të tregojnë drejtime të ndryshme." },
  Italy: { en: "Italy is relevant to journeys involving Adriatic ferry crossings and onward European roads.", sq: "Italia lidhet me udhëtimet që përfshijnë tragetet e Adriatikut dhe rrugët e mëtejshme evropiane." },
  Croatia: { en: "Croatia is a practical reference for longer Adriatic journeys through several countries.", sq: "Kroacia është referencë praktike për udhëtime më të gjata përgjatë Adriatikut në disa vende." },
  Portugal: { en: "Portugal provides a western European reference for longer trips and local driving budgets.", sq: "Portugalia shërben si referencë e Evropës Perëndimore për udhëtime më të gjata dhe buxhete lokale drejtimi." },
  Switzerland: { en: "Switzerland uses the franc; EUR values here are comparison references, not a CHF pump quote.", sq: "Zvicra përdor frangun; vlerat në EUR këtu shërbejnë për krahasim dhe nuk janë çmime pompe në CHF." },
  "United Kingdom": { en: "The United Kingdom uses sterling; EUR values here are comparison references, not a GBP pump quote.", sq: "Mbretëria e Bashkuar përdor stërlinën; vlerat në EUR këtu shërbejnë për krahasim dhe nuk janë çmime pompe në GBP." },
};

const fuels: FuelType[] = ["gasoline95", "diesel", "lpg"];
const fuelNames = { en: { gasoline95: "Petrol 95", diesel: "diesel", lpg: "LPG" }, sq: { gasoline95: "Benzina 95", diesel: "nafta", lpg: "LPG" } } as const;
const fuelSubjects = { en: { gasoline95: "Petrol 95", diesel: "Diesel", lpg: "LPG" }, sq: { gasoline95: "Benzina 95", diesel: "Nafta", lpg: "LPG-ja" } } as const;

/** Currency and nearby markets for an EU member state, in the page language. */
function euContext(name: string, lang: "en" | "sq") {
  const country = euCountryByName(name);
  if (!country) return null;
  const nearby = country.nearby.map((other) => countryLabel(other, lang)).join(", ");
  const converted = country.currency === "EUR" ? "" : lang === "sq"
    ? ` Vlerat në EUR janë referenca të konvertuara nga Komisioni Evropian, jo çmime pompe në ${country.currency}.`
    : ` EUR values are converted references from the European Commission, not a pump quote in ${country.currency}.`;
  return lang === "sq"
    ? `${country.sqName} përdor ${currencyName(country.currency, "sq")}. Tregjet fqinje në këtë faqe: ${nearby}.${converted}`
    : `${name} uses ${currencyName(country.currency, "en")}. Nearby markets on this page: ${nearby}.${converted}`;
}

/** The same dated, fuel-specific editorial model feeds React and prerender/JSON-LD. */
export function countryPageContent(editorial: CountryEditorial, data: LatestEurope | null, lang: "en" | "sq") {
  const name = editorial.dataCountryName;
  const label = countryLabel(editorial.label, lang);
  const row = data?.countries.find((item) => item.country === name);
  const date = isValidSourceDate(data?.as_of) ? data.as_of : null;
  const marketDate = row?.provenance === "date-unverified" || row?.provenance === "historical-fallback"
    ? (isValidSourceDate(row.source_as_of) ? row.source_as_of : null)
    : (isValidSourceDate(row?.source_as_of) ? row.source_as_of : date);
  const values = fuels.map((fuel) => {
    const value = row?.[`${fuel}_eur` as const];
    return `${fuelNames[lang][fuel]}: ${typeof value === "number" && value > 0 && value <= 10 ? `${litrePrice(value, lang)}/L` : (lang === "sq" ? "pa të dhëna" : "unavailable")}`;
  }).join(" · ");
  const sourceLabel = row?.source ?? (row?.provenance === "date-unverified" || row?.provenance === "historical-fallback"
    ? (lang === "sq" ? "vlerë e ruajtur më parë; burimi i këtij tregu i paverifikuar" : "previously collected value; market source unverified")
    : data?.source ?? (lang === "sq" ? "burimi nuk disponohet" : "source unavailable"));
  const dateLabel = marketDate ? formatDate(marketDate, lang) : (isValidSourceDate(row?.last_observed_at) ? `${lang === "sq" ? "Vezhguar" : "Observed"} ${formatDate(row.last_observed_at, lang)}; ${lang === "sq" ? "publikimi i paverifikuar" : "publication date unverified"}` : (lang === "sq" ? "datë e paverifikuar" : "Unverified"));
  const nearby = euCountryByName(name)?.nearby ?? [];
  const baseline = name === "Albania" ? "Greece" : nearby.find((other) => compareCountries(data, name, other, "diesel")) ?? nearby[0] ?? "Albania";
  const comparison = (fuel: FuelType, a = name, b = baseline) => comparisonSentence(compareCountries(data, a, b, fuel), a, b, fuel, lang);
  const nearbyLine = (fuel: FuelType) => {
    const items = nearby.flatMap((other) => {
      const result = compareCountries(data, name, other, fuel);
      if (!result) return [];
      const otherName = countryLabel(other, lang);
      const gap = `${litrePrice(Math.abs(result.differencePerLitre), lang)}/L`;
      if (result.direction === "equal") return [lang === "sq" ? `njësoj si në ${otherName}` : `the same as ${other}`];
      return [lang === "sq"
        ? `${gap} ${result.direction === "a-higher" ? "më shtrenjtë" : "më lirë"} se në ${otherName}`
        : `${gap} ${result.direction === "a-higher" ? "more" : "less"} than ${other}`];
    });
    return items.length ? `${fuelSubjects[lang][fuel]} ${lang === "sq" ? "në" : "in"} ${label}: ${items.join(", ")}.` : null;
  };
  const averageLine = (fuel: FuelType) => {
    const markets = rankableMarkets(data, fuel);
    const average = marketAverage(markets);
    const value = row?.[`${fuel}_eur` as const];
    if (average == null || typeof value !== "number" || !row || isUnverifiedMarket(row)) return null;
    const diff = Math.round(value * 1000) - Math.round(average * 1000);
    const gap = `${litrePrice(Math.abs(diff) / 1000, lang)}/L`;
    const avg = `${litrePrice(average, lang)}/L`;
    if (lang === "sq") return diff === 0
      ? `${fuelSubjects.sq[fuel]} në ${label} është në mesataren e ${markets.length} tregjeve evropiane të buletinit (${avg}).`
      : `${fuelSubjects.sq[fuel]} në ${label} është ${gap} ${diff > 0 ? "mbi" : "nën"} mesataren e ${markets.length} tregjeve evropiane të buletinit (${avg}).`;
    return diff === 0
      ? `${fuelSubjects.en[fuel]} in ${label} matches the average of the ${markets.length} European markets in the bulletin (${avg}).`
      : `${fuelSubjects.en[fuel]} in ${label} is ${gap} ${diff > 0 ? "above" : "below"} the average of the ${markets.length} European markets in the bulletin (${avg}).`;
  };
  const dateNote = lang === "sq"
    ? `Data e burimit: ${dateLabel}. Janë vlera kombëtare orientuese; çmimi në pompë ndryshon.`
    : `Source date: ${dateLabel}. These are national reference values; pump prices vary.`;
  const nearbyLines = (["diesel", "gasoline95"] as FuelType[]).flatMap((fuel) => [nearbyLine(fuel), averageLine(fuel)]).filter((line): line is string => !!line);
  const borderAdvice = name === "Albania"
    ? ["Greece", "Kosovo"].flatMap((other) => fuels.map((fuel) => comparison(fuel, "Albania", other))).join(" ")
    : nearbyLines.length ? `${nearbyLines.join(" ")} ${dateNote}`
    : lang === "sq" ? "Për këtë javë nuk ka çmime të krahasueshme për vendet fqinje." : "No nearby market has a comparable price for this week.";
  const contextText = [context[name]?.[lang], euContext(name, lang)].filter(Boolean).join(" ") || (lang === "sq" ? "Përdorni këto vlera për planifikimin e udhëtimit." : "Use these values for trip planning.");
  // The routes section repeats only the hand-written context; the currency and neighbour list stay in the overview.
  const travelText = context[name]?.[lang] ?? (nearby.length
    ? (lang === "sq" ? "Për udhëtime drejt një vendi fqinj, krahasimi më sipër tregon diferencën për 50 L me karburantin e zgjedhur." : "For a trip into a neighbouring country, the comparison above shows the 50 L difference for the selected fuel.")
    : contextText);
  const averageFaq = averageLine("diesel");

  if (!row || row.provenance === "unavailable") {
    const answer = noticeAnswer(name, lang);
    if (lang === "sq") {
      const none = `Për ${label} nuk kemi mesatare kombëtare të krahasueshme me buletinin e BE-së.`;
      return {
        openingAnswer: answer ?? none,
        marketOverview: `${contextText} ${none} Buletini javor i Komisionit Evropian mbulon vetëm shtetet e BE-së.`,
        albaniaContext: "Krahasojmë vetëm tregje me çmim kombëtar për të njëjtën javë.",
        travelRelevance: `${contextText} Shikoni kushtet e rrugës dhe stacionet e listuara përpara nisjes; kjo faqe nuk raporton çmime në pompa të veçanta.`,
        fuelInterpretation: "Kur nuk jepet oktani ose lloji i gazit, çmimi nuk mund të merret si çmim i benzinës 95 ose LPG-së.",
        borderAdvice: "Nuk llogarisim diferencë kur vetëm njëri nga dy tregjet ka çmim kombëtar të krahasueshëm.",
        dataLimitations: "Llogaritësi i udhëtimit dhe i devijimit pranojnë një çmim që e vendosni vetë.",
        sourceTransparency: "Burimi: asnjë burim që lejon ripërdorimin nuk publikon aktualisht një mesatare kombëtare për këtë treg.",
        faqs: [
          { question: `Sa janë çmimet orientuese të karburantit në ${label}?`, answer: answer ?? none },
          { question: `Si krahasohet nafta në ${label} me atë në ${countryLabel(baseline, lang)}?`, answer: "Nuk e krahasojmë, sepse nuk ka mesatare kombëtare të krahasueshme për të dy tregjet." },
          { question: `A është ky çmimi në çdo pompë në ${label}?`, answer: "Jo. Kontrolloni çmimin e stacionit para furnizimit." },
        ],
      };
    }
    const none = `We have no comparable weekly national average for ${label}.`;
    return {
      openingAnswer: answer ?? none,
      marketOverview: `${contextText} ${none} The European Commission Weekly Oil Bulletin covers EU member states only.`,
      albaniaContext: "We compare only markets that have a national price for the same week.",
      travelRelevance: `${contextText} Check listed stations and road conditions before departure; this page does not report individual pump prices.`,
      fuelInterpretation: "A petrol or gas notice without a specified grade or type cannot establish a Petrol 95 or LPG price.",
      borderAdvice: "We do not calculate a difference when only one of the two markets has a comparable national price.",
      dataLimitations: "The trip and detour calculators accept a price you enter yourself.",
      sourceTransparency: "Source: no source that allows reuse currently publishes a national average for this market.",
      faqs: [
        { question: `What are the reference fuel prices in ${label}?`, answer: answer ?? none },
        { question: `How does ${label} diesel compare with ${baseline}?`, answer: "We do not compare them, because there is no comparable national average for both markets." },
        { question: `Is this the price at every pump in ${label}?`, answer: "No. Check the station price before refuelling." },
      ],
    };
  }

  if (lang === "sq") return {
    openingAnswer: `${values}. Data e publikimit/vëzhgimit: ${dateLabel}. Vlera kombëtare orientuese, jo çmime të garantuara në pompë.`,
    marketOverview: `${contextText} Vlerat kombëtare orientuese: ${values}. Data e burimit për këtë treg: ${dateLabel}.`,
    albaniaContext: "Referenca e BE-së është e ndarë nga njoftimet e datuara të çmimeve në Shqipëri. Për koston reale, vendosni çmimet në pompë, distancën dhe konsumin te llogaritësi i udhëtimit.",
    travelRelevance: `${travelText} Shikoni edhe kushtet e rrugës dhe stacionet e listuara përpara nisjes; kjo faqe nuk raporton çmime në pompa të veçanta.`,
    fuelInterpretation: `Benzina 95, nafta dhe LPG krahasohen veçmas. Mungesa e një çmimi LPG këtu nuk provon mungesën e stacioneve LPG. ${values}.`,
    borderAdvice,
    dataLimitations: "Këto janë vlera orientuese në nivel vendi, jo çmime të konfirmuara në stacione. Krahasimi i 50 L është shembull; konsumi, rruga, devijimet, pagesat dhe çmimi real në pompë mund ta ndryshojnë rezultatin.",
    sourceTransparency: `Burimi: ${sourceLabel}. Data e publikimit/vëzhgimit për këtë treg: ${dateLabel}. Koha kur sistemi ynë e mori skedarin nuk është data e publikimit nga burimi.`,
    faqs: [
      { question: `Sa janë çmimet orientuese të karburantit në ${label}?`, answer: `${values}. Data e burimit: ${dateLabel}.` },
      { question: `Si krahasohet nafta në ${label} me atë në ${countryLabel(baseline, lang)}?`, answer: comparison("diesel") },
      ...(averageFaq ? [{ question: `A është nafta në ${label} më e lirë se mesatarja evropiane?`, answer: averageFaq }] : []),
      { question: `A është ky çmimi në çdo pompë në ${label}?`, answer: "Jo. Janë vlera kombëtare orientuese; çmimet e stacioneve dhe oraret duhen kontrolluar veçmas." },
    ],
  };
  return {
    openingAnswer: `Diesel in ${label}: ${typeof row?.diesel_eur === "number" ? `${litrePrice(row.diesel_eur, lang)}/L` : "unavailable"}; petrol 95: ${typeof row?.gasoline95_eur === "number" ? `${litrePrice(row.gasoline95_eur, lang)}/L` : "unavailable"}. ${marketDate ? "Price date" : "Publication/observation status"}: ${dateLabel}. National reference values, not guaranteed individual pump prices.`,
    marketOverview: `${contextText} National reference values: ${values}. Source date for this market: ${dateLabel}.`,
    albaniaContext: "The EU reference is separate from Albania’s dated price notices. To compare actual costs, enter the pump prices and your own distance and consumption in the trip calculator.",
    travelRelevance: `${travelText} Check listed stations and road conditions before departure; this page does not report individual pump prices.`,
    fuelInterpretation: `Petrol 95, diesel and LPG are compared separately. Missing LPG data here does not prove that LPG stations are absent. ${values}.`,
    borderAdvice,
    dataLimitations: "These are country-level reference values, not confirmed station prices. The 50 L comparison is illustrative; consumption, route, detours, payment and the actual pump price can change the result.",
    sourceTransparency: `Source: ${sourceLabel}. Publication/observation date for this market: ${dateLabel}. The time our system fetched the file is not the upstream publication date.`,
    faqs: [
      { question: `What are the reference fuel prices in ${label}?`, answer: `${values}. Source date: ${dateLabel}.` },
      { question: `How does ${label} diesel compare with ${baseline}?`, answer: comparison("diesel") },
      ...(averageFaq ? [{ question: `Is diesel in ${label} cheaper than the European average?`, answer: averageFaq }] : []),
      { question: `Is this the price at every pump in ${label}?`, answer: "No. These are national reference values; check station prices and opening hours separately." },
    ],
  };
}
