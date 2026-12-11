export type CountryPrices = {
  country: string;
  gasoline95_eur: number | null;
  diesel_eur: number | null;
  lpg_eur: number | null;
  source?: string;
  source_url?: string;
  source_as_of?: string;
  last_observed_at?: string;
  /** "unavailable": no licensed current reference; the row keeps only its identity. */
  provenance?: "historical-fallback" | "date-unverified" | "unavailable";
};

export type LatestEurope = {
  region: string;
  as_of: string;
  source: string;
  source_url: string;
  fetched_at_utc: string;
  unit: string;
  countries: CountryPrices[];
};

export type FuelType = "gasoline95" | "diesel" | "lpg";
export const FUEL_TYPES: FuelType[] = ["gasoline95", "diesel", "lpg"];
