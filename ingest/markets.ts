/**
 * Stable market identifiers. ISO 3166-1 alpha-2, with "XK" for Kosovo (the
 * user-assigned code used by the EU, IMF and most data providers; it is not
 * an official ISO allocation). The legacy name is the exact `country` string
 * published in data/latest.json and must never change for installed clients.
 */
export const LEGACY_MARKETS: Record<string, string> = {
  AL: "Albania", AD: "Andorra", BY: "Belarus", BE: "Belgium", BA: "Bosnia and Herzegovina",
  BG: "Bulgaria", HR: "Croatia", CZ: "Czechia", EE: "Estonia", FR: "France", DE: "Germany",
  GR: "Greece", HU: "Hungary", IT: "Italy", XK: "Kosovo", LV: "Latvia", LT: "Lithuania",
  LU: "Luxembourg", MD: "Moldova", NL: "Netherlands", PL: "Poland", PT: "Portugal",
  RO: "Romania", RU: "Russia", SM: "San Marino", RS: "Serbia", SK: "Slovakia", SI: "Slovenia",
  ES: "Spain", CH: "Switzerland", TR: "Turkey", UA: "Ukraine", GB: "United Kingdom",
};

const BY_NAME = new Map(Object.entries(LEGACY_MARKETS).map(([code, name]) => [name.toLowerCase(), code]));
const ALIASES: Record<string, string> = { "the netherlands": "NL", "türkiye": "TR", "czech republic": "CZ" };

export function marketCode(name: string): string | null {
  const key = name.replace(/\s+/g, " ").trim().toLowerCase();
  return BY_NAME.get(key) ?? ALIASES[key] ?? null;
}

/** EU Weekly Oil Bulletin rows are published by English member-state name. */
export const EU27: Record<string, string> = {
  Austria: "AT", Belgium: "BE", Bulgaria: "BG", Croatia: "HR", Cyprus: "CY", Czechia: "CZ",
  Denmark: "DK", Estonia: "EE", Finland: "FI", France: "FR", Germany: "DE", Greece: "GR",
  Hungary: "HU", Ireland: "IE", Italy: "IT", Latvia: "LV", Lithuania: "LT", Luxembourg: "LU",
  Malta: "MT", Netherlands: "NL", Poland: "PL", Portugal: "PT", Romania: "RO", Slovakia: "SK",
  Slovenia: "SI", Spain: "ES", Sweden: "SE",
};
