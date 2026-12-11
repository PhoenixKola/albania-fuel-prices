import bulletin from "../../../data/v2/eu-weekly.json";
import type { LatestEurope } from "../models/fuel";
import { referenceInfo, resolveWebReference, weeklyTrends, type EuWeeklyFile } from "../models/webReference";

/** Markets the site has always listed outside the EU; kept for routes, favourites and selection only. */
export const NON_EU_MARKETS = [
  "Albania", "Andorra", "Belarus", "Bosnia and Herzegovina", "Kosovo", "Moldova", "Russia",
  "San Marino", "Serbia", "Switzerland", "Turkey", "Ukraine", "United Kingdom",
].map((country) => ({ country }));

/** Same-origin copy of the accepted bulletin file, published with each deployment. */
export const EU_REFERENCE_PATH = "/data/eu-weekly.v1.json";

export const EU_WEEKLY = bulletin as EuWeeklyFile;
export const WEB_REFERENCE: LatestEurope = resolveWebReference(NON_EU_MARKETS, EU_WEEKLY);
export const WEB_TRENDS = weeklyTrends(EU_WEEKLY);
export const REFERENCE_INFO = referenceInfo(EU_WEEKLY);

export function resolveFetchedReference(raw: unknown): LatestEurope | null {
  const resolved = resolveWebReference(NON_EU_MARKETS, raw as EuWeeklyFile);
  return resolved.as_of ? resolved : null;
}
