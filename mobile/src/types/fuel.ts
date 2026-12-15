import type { MobileFuelNotice } from "../../../shared/mobileFuelNotice";

export type FuelType = "gasoline95" | "diesel" | "lpg";

export type CountryPrices = {
  country: string;
  gasoline95_eur: number | null;
  diesel_eur: number | null;
  lpg_eur: number | null;
  source?: string;
  source_url?: string;
  source_as_of?: string;
  last_observed_at?: string;
  provenance?: "historical-fallback" | "date-unverified";
  regional_notice?: MobileFuelNotice;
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
