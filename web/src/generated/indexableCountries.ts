/**
 * GENERATED FILE — do not edit by hand.
 * Produced by scripts/generateAnalysis.ts from data/v2/eu-weekly.json on each build.
 */

/** Country slugs with a licensed reference or an official decision module. Others are noindexed. */
export const INDEXABLE_COUNTRY_SLUGS: string[] = [
  "albania",
  "kosovo",
  "greece",
  "italy",
  "croatia",
  "portugal"
];

export function isCountryIndexable(slug: string): boolean {
  return INDEXABLE_COUNTRY_SLUGS.includes(slug);
}
