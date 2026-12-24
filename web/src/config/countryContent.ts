import { EU_COUNTRIES } from "./euCountries";

/** Country route metadata. Mutable price copy lives in countryPageContent.ts. */
export type CountryEditorial = {
  slug: string;
  label: string;
  dataCountryName: string;
  metaTitle: string;
  metaDescription: string;
  lastmod?: string;
};

// Greece and Italy keep the Albania-facing metadata they were already indexed with.
const ALBANIA_FACING: Partial<Record<string, Pick<CountryEditorial, "metaTitle" | "metaDescription">>> = {
  greece: { metaTitle: "Greece Fuel Prices | Petrol & Diesel vs Albania", metaDescription: "Greece reference prices per litre; compare each fuel with Albania and a 50 L difference." },
  italy: { metaTitle: "Italy Fuel Prices | Petrol, Diesel & LPG vs Albania", metaDescription: "Italy reference prices per litre, fuel-specific comparison with Albania and trip-budget context." },
};

const EU_EDITORIAL: CountryEditorial[] = EU_COUNTRIES.map((country) => ({
  slug: country.slug,
  lastmod: "2026-12-24",
  label: country.name,
  dataCountryName: country.name,
  metaTitle: ALBANIA_FACING[country.slug]?.metaTitle ?? `${country.name} Fuel Prices | Petrol, Diesel & LPG per Litre`,
  metaDescription: ALBANIA_FACING[country.slug]?.metaDescription
    ?? `${country.name} petrol 95, diesel and LPG prices per litre from the weekly EU Oil Bulletin, compared with ${country.nearby.slice(0, 2).join(", ")} and the EU average.`,
}));

export const COUNTRY_EDITORIAL: CountryEditorial[] = [
  {
    slug: "albania",
    lastmod: "2026-11-15",
    label: "Albania",
    dataCountryName: "Albania",
    metaTitle: "Albania Fuel Prices | Diesel, Petrol & Gas in Lek per Litre",
    metaDescription:
      "See the last recorded Albanian fuel prices in lek per litre with their date and source, then estimate a trip with the price at your pump."
  },
  {
    slug: "kosovo",
    lastmod: "2026-11-15",
    label: "Kosovo",
    dataCountryName: "Kosovo",
    metaTitle: "Kosovo Fuel Prices | Dated Petrol, Diesel & Gas Ceilings",
    metaDescription:
      "Check Kosovo fuel prices in euros per litre from ministry notices, the dates each notice covers and the cost of a 50-litre fill."
  },
  ...EU_EDITORIAL,
  {
    slug: "montenegro",
    label: "Montenegro",
    dataCountryName: "Montenegro",
    metaTitle: "Montenegro Fuel Prices | Petrol, Diesel & LPG | Karburanti Sot",
    metaDescription:
      "Montenegro fuel market context for Albanian drivers planning coastal Adriatic routes."
  },
  {
    slug: "north-macedonia",
    label: "North Macedonia",
    dataCountryName: "North Macedonia",
    metaTitle: "North Macedonia Fuel Prices — Petrol, Diesel & LPG",
    metaDescription:
      "North Macedonia fuel market context for drivers heading east from Albania via Ohrid."
  },
  {
    slug: "switzerland",
    label: "Switzerland",
    dataCountryName: "Switzerland",
    metaTitle: "Switzerland Fuel Prices | Petrol, Diesel & LPG | Karburanti Sot",
    metaDescription:
      "Swiss petrol, diesel and LPG reference prices, source-date context and comparisons with Albania."
  },
  {
    slug: "united-kingdom",
    label: "United Kingdom",
    dataCountryName: "United Kingdom",
    metaTitle: "UK Fuel Prices | Petrol, Diesel & LPG | Karburanti Sot",
    metaDescription:
      "UK fuel prices as a non-euro benchmark, and how they compare with Albania and the eurozone."
  }
];

export function getCountryEditorial(slug: string): CountryEditorial | undefined {
  return COUNTRY_EDITORIAL.find((country) => country.slug === slug);
}
