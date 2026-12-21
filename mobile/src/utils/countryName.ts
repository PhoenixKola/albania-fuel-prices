import type { Lang } from "../i18n";

/** Data keys stay English; only the visible name is translated. */
const SQ: Record<string, string> = {
  Albania: "Shqipëria",
  Andorra: "Andorra",
  Austria: "Austria",
  Belgium: "Belgjika",
  "Bosnia and Herzegovina": "Bosnja dhe Hercegovina",
  Bulgaria: "Bullgaria",
  Croatia: "Kroacia",
  Cyprus: "Qiproja",
  Czechia: "Çekia",
  "Czech Republic": "Çekia",
  Denmark: "Danimarka",
  Estonia: "Estonia",
  Finland: "Finlanda",
  France: "Franca",
  Germany: "Gjermania",
  Greece: "Greqia",
  Hungary: "Hungaria",
  Iceland: "Islanda",
  Ireland: "Irlanda",
  Italy: "Italia",
  Kosovo: "Kosova",
  Latvia: "Letonia",
  Liechtenstein: "Lihtenshtajni",
  Lithuania: "Lituania",
  Luxembourg: "Luksemburgu",
  Malta: "Malta",
  Moldova: "Moldavia",
  Monaco: "Monako",
  Montenegro: "Mali i Zi",
  Netherlands: "Holanda",
  "North Macedonia": "Maqedonia e Veriut",
  Norway: "Norvegjia",
  Poland: "Polonia",
  Portugal: "Portugalia",
  Romania: "Rumania",
  Serbia: "Serbia",
  Slovakia: "Sllovakia",
  Slovenia: "Sllovenia",
  Spain: "Spanja",
  Sweden: "Suedia",
  Switzerland: "Zvicra",
  Turkey: "Turqia",
  Ukraine: "Ukraina",
  "United Kingdom": "Mbretëria e Bashkuar",
};

export function countryName(country: string, lang: Lang) {
  return lang === "sq" ? SQ[country] ?? country : country;
}

/** Search matches either language, without diacritics. */
export function countrySearchKey(country: string) {
  return `${country} ${SQ[country] ?? ""}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase();
}
