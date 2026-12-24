import { SQ_COUNTRY_PREFIX } from "./sqPaths";

/** An EU member state covered by the European Commission Weekly Oil Bulletin. */
export type EuCountry = {
  /** Name used in the price data. */
  name: string;
  slug: string;
  /** Albanian definite form, used as a sentence subject ("Gjermania"). */
  sqName: string;
  /** Albanian form after "në" ("në Gjermani"); also the Albanian URL suffix without diacritics. */
  sqIn: string;
  sqSlug: string;
  currency: string;
  /** EU markets a driver is likely to compare: land neighbours, or the nearest ferry links for islands. */
  nearby: string[];
};

export const EU_COUNTRIES: EuCountry[] = [
  { name: "Austria", slug: "austria", sqName: "Austria", sqIn: "Austri", sqSlug: "austri", currency: "EUR", nearby: ["Germany", "Italy", "Slovenia", "Hungary", "Slovakia", "Czechia"] },
  { name: "Belgium", slug: "belgium", sqName: "Belgjika", sqIn: "Belgjikë", sqSlug: "belgjike", currency: "EUR", nearby: ["France", "Netherlands", "Germany", "Luxembourg"] },
  { name: "Bulgaria", slug: "bulgaria", sqName: "Bullgaria", sqIn: "Bullgari", sqSlug: "bullgari", currency: "EUR", nearby: ["Greece", "Romania"] },
  { name: "Croatia", slug: "croatia", sqName: "Kroacia", sqIn: "Kroaci", sqSlug: "kroaci", currency: "EUR", nearby: ["Slovenia", "Hungary", "Italy"] },
  { name: "Cyprus", slug: "cyprus", sqName: "Qiproja", sqIn: "Qipro", sqSlug: "qipro", currency: "EUR", nearby: ["Greece"] },
  { name: "Czechia", slug: "czechia", sqName: "Çekia", sqIn: "Çeki", sqSlug: "ceki", currency: "CZK", nearby: ["Germany", "Austria", "Poland", "Slovakia"] },
  { name: "Denmark", slug: "denmark", sqName: "Danimarka", sqIn: "Danimarkë", sqSlug: "danimarke", currency: "DKK", nearby: ["Germany", "Sweden"] },
  { name: "Estonia", slug: "estonia", sqName: "Estonia", sqIn: "Estoni", sqSlug: "estoni", currency: "EUR", nearby: ["Latvia", "Finland"] },
  { name: "Finland", slug: "finland", sqName: "Finlanda", sqIn: "Finlandë", sqSlug: "finlande", currency: "EUR", nearby: ["Sweden", "Estonia"] },
  { name: "France", slug: "france", sqName: "Franca", sqIn: "Francë", sqSlug: "france", currency: "EUR", nearby: ["Spain", "Italy", "Germany", "Belgium", "Luxembourg"] },
  { name: "Germany", slug: "germany", sqName: "Gjermania", sqIn: "Gjermani", sqSlug: "gjermani", currency: "EUR", nearby: ["Austria", "France", "Poland", "Czechia", "Netherlands", "Denmark", "Belgium", "Luxembourg"] },
  { name: "Greece", slug: "greece", sqName: "Greqia", sqIn: "Greqi", sqSlug: "greqi", currency: "EUR", nearby: ["Albania", "Bulgaria", "Italy", "Cyprus"] },
  { name: "Hungary", slug: "hungary", sqName: "Hungaria", sqIn: "Hungari", sqSlug: "hungari", currency: "HUF", nearby: ["Austria", "Slovakia", "Romania", "Croatia", "Slovenia"] },
  { name: "Ireland", slug: "ireland", sqName: "Irlanda", sqIn: "Irlandë", sqSlug: "irlande", currency: "EUR", nearby: ["France"] },
  { name: "Italy", slug: "italy", sqName: "Italia", sqIn: "Itali", sqSlug: "itali", currency: "EUR", nearby: ["Albania", "France", "Austria", "Slovenia", "Croatia", "Greece"] },
  { name: "Latvia", slug: "latvia", sqName: "Letonia", sqIn: "Letoni", sqSlug: "letoni", currency: "EUR", nearby: ["Estonia", "Lithuania"] },
  { name: "Lithuania", slug: "lithuania", sqName: "Lituania", sqIn: "Lituani", sqSlug: "lituani", currency: "EUR", nearby: ["Latvia", "Poland"] },
  { name: "Luxembourg", slug: "luxembourg", sqName: "Luksemburgu", sqIn: "Luksemburg", sqSlug: "luksemburg", currency: "EUR", nearby: ["Belgium", "France", "Germany"] },
  { name: "Malta", slug: "malta", sqName: "Malta", sqIn: "Maltë", sqSlug: "malte", currency: "EUR", nearby: ["Italy"] },
  { name: "Netherlands", slug: "netherlands", sqName: "Holanda", sqIn: "Holandë", sqSlug: "holande", currency: "EUR", nearby: ["Belgium", "Germany"] },
  { name: "Poland", slug: "poland", sqName: "Polonia", sqIn: "Poloni", sqSlug: "poloni", currency: "PLN", nearby: ["Germany", "Czechia", "Slovakia", "Lithuania"] },
  { name: "Portugal", slug: "portugal", sqName: "Portugalia", sqIn: "Portugali", sqSlug: "portugali", currency: "EUR", nearby: ["Spain"] },
  { name: "Romania", slug: "romania", sqName: "Rumania", sqIn: "Rumani", sqSlug: "rumani", currency: "RON", nearby: ["Bulgaria", "Hungary"] },
  { name: "Slovakia", slug: "slovakia", sqName: "Sllovakia", sqIn: "Sllovaki", sqSlug: "sllovaki", currency: "EUR", nearby: ["Czechia", "Austria", "Hungary", "Poland"] },
  { name: "Slovenia", slug: "slovenia", sqName: "Sllovenia", sqIn: "Slloveni", sqSlug: "slloveni", currency: "EUR", nearby: ["Italy", "Austria", "Croatia", "Hungary"] },
  { name: "Spain", slug: "spain", sqName: "Spanja", sqIn: "Spanjë", sqSlug: "spanje", currency: "EUR", nearby: ["France", "Portugal"] },
  { name: "Sweden", slug: "sweden", sqName: "Suedia", sqIn: "Suedi", sqSlug: "suedi", currency: "SEK", nearby: ["Finland", "Denmark"] },
];

const byName = new Map(EU_COUNTRIES.map(country => [country.name, country]));
const bySlug = new Map(EU_COUNTRIES.map(country => [country.slug, country]));
const bySqSlug = new Map(EU_COUNTRIES.map(country => [country.sqSlug, country]));

export const euCountryByName = (name: string) => byName.get(name);
export const euCountryBySlug = (slug: string) => bySlug.get(slug);
export const euCountryBySqSlug = (sqSlug: string) => bySqSlug.get(sqSlug);
export const sqCountryPath = (country: EuCountry) => `${SQ_COUNTRY_PREFIX}${country.sqSlug}`;

const currencyNames: Record<string, { en: string; sq: string }> = {
  EUR: { en: "the euro", sq: "euron" },
  CZK: { en: "the Czech koruna (CZK)", sq: "korunën çeke (CZK)" },
  DKK: { en: "the Danish krone (DKK)", sq: "koronën daneze (DKK)" },
  HUF: { en: "the Hungarian forint (HUF)", sq: "forintin hungarez (HUF)" },
  PLN: { en: "the Polish złoty (PLN)", sq: "zlotin polak (PLN)" },
  RON: { en: "the Romanian leu (RON)", sq: "leun rumun (RON)" },
  SEK: { en: "the Swedish krona (SEK)", sq: "koronën suedeze (SEK)" },
};

export const currencyName = (code: string, lang: "en" | "sq") => currencyNames[code]?.[lang] ?? code;

export const sqCountryTitle = (country: EuCountry) => `Çmimet e karburanteve në ${country.sqIn}: benzina, nafta, LPG | Karburanti Sot`;
export const sqCountryDescription = (country: EuCountry) =>
  `Çmimet javore të benzinës 95, naftës dhe LPG-së në ${country.sqIn} nga buletini i BE-së, të krahasuara me vendet fqinje dhe mesataren evropiane.`;
