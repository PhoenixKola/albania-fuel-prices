import { languagePairs } from "./growth";
import { noticeAnswer, regionalUpdate, regionalAmount, regionalNotices, regionalDateRange } from "./regionalNotices";
import type { LatestEurope } from "../models/fuel";
import { isValidSourceDate, compareCountries } from "../models/countryComparison";

export const SQ_ALBANIA_PATH = "/sq/cmimet-e-karburanteve-ne-shqiperi";
export const EN_ALBANIA_PATH = "/fuel-prices/albania";
export const SQ_ALBANIA_PUBLISHED = "2026-11-15";
export const SQ_ALBANIA_UPDATED = "2026-12-11";
export const SQ_ALBANIA_TITLE = "Çmimet e karburanteve në Shqipëri | Naftë, benzinë, gaz";
export const SQ_ALBANIA_DESCRIPTION = "Karburantet në Shqipëri: vendimi i fundit i çmimit tavan me datën dhe statusin e tij, referencat e BE-së për fqinjët dhe stacionet afër. Pa çmime të hamendësuara.";

const pairs = [[EN_ALBANIA_PATH, SQ_ALBANIA_PATH], ...languagePairs];
export function pairedAlbaniaPath(path: string) {
  return pairs.find(pair => pair.includes(path))?.find(other => other !== path) ?? null;
}

export function albaniaAlternates(path: string) {
  const pair = pairs.find(pair => pair.includes(path));
  return pair ? [{ lang: "en", path: pair[0] }, { lang: "sq", path: pair[1] }] : [];
}


export function sqDate(date: string | null) {
  if (!date || !isValidSourceDate(date)) return "datë e paverifikuar";
  const months = ["janar", "shkurt", "mars", "prill", "maj", "qershor", "korrik", "gusht", "shtator", "tetor", "nëntor", "dhjetor"];
  const [year, month, day] = date.split("-").map(Number);
  return `${day} ${months[month - 1]} ${year}`;
}

export function albaniaSqModel(data: LatestEurope | null, fx?: { rate: number; date: string } | null, now = new Date()) {
  const row = data?.countries.find(row => row.country === "Albania");
  const unavailable = !row || row.provenance === "unavailable";
  const source = row?.source ?? (!row?.provenance ? data?.source : null);
  const candidateUrl = row?.source_url ?? (!row?.provenance ? data?.source_url : null);
  let sourceUrl: string | null = null;
  try { if (candidateUrl && new URL(candidateUrl).protocol === "https:") sourceUrl = candidateUrl; } catch { /* Unusable provenance stays unlinked. */ }
  const verified = !!row && !row.provenance && typeof source === "string" && !!source.trim() && !!sourceUrl && isValidSourceDate(row.source_as_of ?? data?.as_of, now);
  const date = verified ? row!.source_as_of ?? data!.as_of : isValidSourceDate(row?.last_observed_at, now) ? row.last_observed_at : null;
  const usableFx = fx && Number.isFinite(fx.rate) && fx.rate > 50 && fx.rate < 250 && isValidSourceDate(fx.date, now) && now.getTime() - Date.parse(fx.date) <= 7 * 86400000 ? fx : null;
  const fuels = ([['diesel', 'Naftë (diesel)'], ['gasoline95', 'Benzinë 95'], ['lpg', 'Gaz për automjete (LPG)']] as const).map(([key, label]) => {
    const value = row?.[`${key}_eur`];
    const eur = typeof value === "number" && Number.isFinite(value) && value >= .1 && value <= 10 ? value : null;
    return { key, label, eur, tank: eur == null ? null : eur * 50, all: eur != null && usableFx ? eur * usableFx.rate : null };
  });
  const stale = !verified || !date || now.getTime() - Date.parse(date) > 3 * 86400000;
  // Deterministic SQ formatting also works in browsers with reduced ICU locales.
  const number = (value: number, digits: number) => value.toFixed(digits).replace(".", ",");
  const price = (value: number | null, digits = 3) => value == null ? "Nuk disponohet" : `${number(value, digits)} €`;
  const diesel = fuels[0];
  const dateLabel = unavailable ? "Nuk ka referencë kombëtare aktuale të licencuar" : date ? `${verified ? "Data e çmimit" : "Vëzhguar më"} ${sqDate(date)}` : "Data e leximit nuk është verifikuar";
  const comparisons = ([['Greece', 'Greqi'], ['Kosovo', 'Kosovë']] as const).map(([country, label]) => {
    const other = data?.countries.find(row => row.country === country);
    const otherDate = other?.source_as_of ?? data?.as_of;
    let otherSourced = false;
    try {
      const url = other?.source_url ?? (country === "Kosovo" ? undefined : data?.source_url);
      otherSourced = !!(other?.source ?? (country === "Kosovo" ? undefined : data?.source)) && !!url && new URL(url).protocol === "https:";
    } catch { /* An untraceable reading is not a numerical comparison. */ }
    if (unavailable) return {
      country, label, text: other?.source_as_of && other.source && typeof other.diesel_eur === "number" && typeof other.gasoline95_eur === "number"
        ? `Shqipëria nuk ka referencë kombëtare aktuale, ndaj nuk llogarisim diferencë. Referenca javore e BE-së për ${label} (java e ${sqDate(other.source_as_of)}): nafta ${price(other.diesel_eur)}/L, benzina 95 ${price(other.gasoline95_eur)}/L.`
        : `Krahasimi numerik nuk shfaqet: as Shqipëria as ${label} nuk kanë referencë kombëtare aktuale të licencuar në këtë faqe.`,
    };
    if (!verified || !other || !otherSourced || other.provenance || !isValidSourceDate(otherDate, now) || (country === "Kosovo" && !other.source_as_of)) return {
      country, label, text: `Krahasimi numerik nuk shfaqet pa datë publikimi të verifikuar për të dy tregjet.${isValidSourceDate(other?.last_observed_at, now) ? ` Vlera e ruajtur për këtë treg është vëzhguar më ${sqDate(other.last_observed_at)}; publikimi mbetet i paverifikuar.` : ""}`,
    };
    const parts = ([['diesel', 'Nafta'], ['gasoline95', 'Benzina 95']] as const).flatMap(([fuel, name]) => {
      const result = compareCountries(data, "Albania", country, fuel, 50, now);
      if (!result || result.provisional) return [];
      return [`${name}: ${price(result.priceA)}/L në Shqipëri dhe ${price(result.priceB)}/L në ${label}. Diferenca për 50 L është ${price(Math.abs(result.differenceForTank), 2)}${result.direction === "equal" ? " (vlera të barabarta)" : ` ${result.direction === "a-higher" ? "më shumë" : "më pak"} në Shqipëri`}.`];
    });
    return { country, label, text: `${parts.length ? parts.join(" ") : "Nuk ka çmime të përdorshme për krahasim."} Publikimet: Shqipëri ${sqDate(date)}; ${label} ${sqDate(otherDate)}.${date !== otherDate ? " Datat ndryshojnë; ky nuk është krahasim i së njëjtës ditë." : ""} Këto janë referenca të datuara, jo premtim kursimi në pompë.` };
  });
  const notice = unavailable && row ? regionalNotices("AL", now.getTime())[0] : undefined;
  const answer = unavailable ? ((notice && noticeAnswer("Albania", "sq", now.getTime())) ?? "Për Shqipërinë nuk kemi një mesatare kombëtare të krahasueshme me buletinin e BE-së.") : diesel.eur == null ? "Nuk kemi një vlerë të përdorshme për naftën. Nuk e zëvendësojmë me një çmim të hamendësuar." : `Vlera orientuese e naftës është ${price(diesel.eur)} për litër. ${dateLabel}. Kjo është një referencë kombëtare për planifikim, jo çmim i garantuar në një pikë karburanti.`;
  const faqs = [
    { question: "Sa kushton nafta sot në Shqipëri?", answer: `${answer} ${stale ? "Leximi nuk është verifikuar si çmim i sotëm; kontrolloni çmimin në pompë para furnizimit." : "Edhe një publikim i ditës nuk vërteton çmimin në çdo pompë."}` },
    { question: "Sa kushtojnë 50 litra naftë?", answer: notice?.prices.diesel ? `Me çmimin tavan të datës ${regionalDateRange(notice, "sq")}, 50 litra naftë kushtojnë ${regionalAmount(notice.prices.diesel, notice.currency, "sq", 50)}. Kontrolloni çmimin në pompë.` : diesel.tank == null ? "Llogaritja nuk disponohet pa një çmim të përdorshëm për litër." : `Me këtë lexim të datuar: 50 L × ${price(diesel.eur)} për litër = ${price(diesel.tank, 2)}. Shuma reale varet nga çmimi i pikës ku furnizoheni.` },
    { question: "A janë këto çmimet tavan të Bordit të Transparencës?", answer: notice ? "Shifrat e njoftimit janë çmime tavan të datuara. Shihni burimin dhe statusin e verifikimit përpara se t’i përdorni." : `Jo. ${unavailable ? "Për Shqipërinë këtu nuk ka referencë kombëtare aktuale." : "Këtu paraqiten referenca kombëtare nga burimi i shënuar."} Një çmim tavan është kufi maksimal i përcaktuar në një vendim zyrtar; nuk është çmim i vëzhguar në çdo pompë. Vendimin e fundit të Bordit e shfaqim veçmas, me numrin, datën e hyrjes në fuqi dhe lidhjen te njoftimi zyrtar; kur nuk mund ta konfirmojmë që është ende në fuqi, e paraqesim si regjistrim të datuar.` },
    { question: "Çfarë do të thotë çmimi në lekë?", answer: notice ? "Shifrat e njoftimit janë në lekë për litër dhe nuk janë konvertuar nga euro." : usableFx ? `Është vetëm përllogaritje: EUR/L × ${number(usableFx.rate, 4)} ALL për EUR, me kurs të datës ${sqDate(usableFx.date)}. Nuk është matje e çmimit në pompë dhe nuk përfshin kursin ose tarifat e bankës suaj.` : "Konvertimi në lekë nuk disponohet pa një kurs të vlefshëm dhe të datuar. Vlerat në EUR mbeten të përdorshme si referencë; nuk përdorim kurs të hamendësuar." },
    { question: "A tregon harta çmimin e çdo stacioni?", answer: "Jo. Harta ndihmon të gjeni stacione të listuara, largësinë e përafërt dhe oraret kur disponohen. Për Shqipërinë nuk kemi çmime të verifikuara për pompat; çmime pikash shfaqen vetëm për Francën, nga burimi zyrtar francez." },
  ];
  return { notice, fuels, comparisons, verified, unavailable, date, dateLabel, source: unavailable ? "asnjë burim i licencuar për ripërdorim" : source ?? "Burimi i këtij leximi nuk është verifikuar", sourceUrl, fx: usableFx, stale, answer, faqs, price, number };
}

export function sqAlbaniaSchema(data: LatestEurope | null) {
  const m = albaniaSqModel(data);
  return { "@context": "https://schema.org", "@type": "WebPage", inLanguage: "sq", name: SQ_ALBANIA_TITLE, description: SQ_ALBANIA_DESCRIPTION, url: `https://karburantisot.com${SQ_ALBANIA_PATH}`, ...(m.unavailable ? { dateModified: [SQ_ALBANIA_UPDATED, regionalUpdate("AL"), data?.as_of].filter(Boolean).sort().at(-1) } : m.verified && m.date ? { dateModified: m.date > SQ_ALBANIA_UPDATED ? m.date : SQ_ALBANIA_UPDATED, isBasedOn: m.sourceUrl ?? undefined } : {}), mainEntity: { "@type": "FAQPage", inLanguage: "sq", mainEntity: m.faqs.filter((_, i) => i !== 3).map(f => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })) } };
}
