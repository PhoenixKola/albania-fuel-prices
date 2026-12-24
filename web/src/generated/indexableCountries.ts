/**
 * GENERATED FILE — do not edit by hand.
 * Produced by scripts/generateAnalysis.ts from data/v2/eu-weekly.json on each build.
 */

/** Country slugs with a licensed reference or an official decision module. Others are noindexed. */
export const INDEXABLE_COUNTRY_SLUGS: string[] = [
  "albania",
  "kosovo",
  "austria",
  "belgium",
  "bulgaria",
  "croatia",
  "cyprus",
  "czechia",
  "denmark",
  "estonia",
  "finland",
  "france",
  "germany",
  "greece",
  "hungary",
  "ireland",
  "italy",
  "latvia",
  "lithuania",
  "luxembourg",
  "malta",
  "netherlands",
  "poland",
  "portugal",
  "romania",
  "slovakia",
  "slovenia",
  "spain",
  "sweden"
];

export function isCountryIndexable(slug: string): boolean {
  return INDEXABLE_COUNTRY_SLUGS.includes(slug);
}
