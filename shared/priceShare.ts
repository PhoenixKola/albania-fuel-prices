export type ShareLang = "en" | "sq";
export const publicSite = "https://karburantisot.com";
export const shareLabel = (lang: ShareLang) => lang === "sq" ? "Ndaj" : "Share";
export const shareNumber = (value: number, lang: ShareLang, digits = 3) => {
  const text = value.toFixed(digits);
  return lang === "sq" ? text.replace(".", ",") : text;
};

export function verifiedReference(data: {
  as_of: string; source: string;
  countries: { country: string; source_as_of?: string; source?: string; provenance?: string; gasoline95_eur: number | null; diesel_eur: number | null; lpg_eur: number | null }[];
}, country: string, fuel: "gasoline95" | "diesel" | "lpg", now = Date.now()) {
  const row = data.countries.find(r => r.country === country);
  if (!row || row.provenance || (country === "Kosovo" && !row.source_as_of)) return null;
  const date = row.source_as_of ?? data.as_of;
  const source = row.source ?? data.source;
  const amount = row[`${fuel}_eur`];
  const epoch = Date.parse(date);
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount < .1 || amount > 10 ||
      !source?.trim() || !/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(epoch)
      || new Date(epoch).toISOString().slice(0, 10) !== date || epoch > now) return null;
  return { amount, date, source, epoch, stale: now - epoch > 3 * 86400000 };
}
export type Reference = NonNullable<ReturnType<typeof verifiedReference>>;
export function referenceShare(value: Reference, country: string, fuel: string, lang: ShareLang, path: string) {
  const sq = lang === "sq";
  // Only canonical public routes, never a current URL with a query or coordinates.
  const canonical = /^\/(?:fuel-prices\/[a-z-]+|sq\/cmimet-e-karburanteve-ne-shqiperi)$/.test(path) ? path : "/";
  return [`${country} · ${fuel} · ${sq ? "referencë kombëtare" : "national reference"}`,
    `${shareNumber(value.amount, lang)} EUR/L · ${value.date} · ${value.source}`,
    value.stale ? (sq ? "Lexim i mëparshëm. Çmimet në pompë mund të ndryshojnë." : "Older reading. Pump prices may differ.") :
      (sq ? "Çmimet në pompë mund të ndryshojnë." : "Pump prices may differ."), publicSite + canonical].join("\n");
}
export function savingsShare(input: { grade: string; baselineEur: string; candidateEur: string; baselineDate: string; candidateDate: string; litres: number; km: number; consumption: number; travel: number; net: number }, lang: ShareLang) {
  const sq = lang === "sq";
  return [
    `${sq ? "Kursim neto i vlerësuar" : "Estimated net saving"} · FR · ${input.grade} · ${shareNumber(input.net, lang, 2)} EUR`,
    `${input.baselineEur} EUR/L (${input.baselineDate}) → ${input.candidateEur} EUR/L (${input.candidateDate}) · prix-carburants.gouv.fr`,
    `${input.litres} L · ${input.km} km ${sq ? "shtesë gjithsej" : "total extra driving"} · ${input.consumption} L/100 km · ${input.travel} EUR/L`,
    sq ? "Pa kohën dhe tarifat rrugore." : "Excludes time and tolls.", publicSite + "/stations",
  ].join("\n");
}
