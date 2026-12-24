/**
 * GENERATED FILE — do not edit by hand.
 * Produced by scripts/generateAnalysis.ts from data/v2/eu-weekly.json on each build.
 */

export type AnalysisMeta = {
  /** Newest accepted Commission week. */
  asOf: string;
  /** Frozen legacy feed date; the data-as-of marker contract for installed apps. */
  legacyAsOf: string;
  dataAgeDays: number;
  stale: boolean;
  staleAfterDays: number;
  historyOk: boolean;
  startDate: string;
  endDate: string;
  startLabel: string;
  endLabel: string;
  weeksObserved: number;
  countriesAnalysed: number;
};

export const ANALYSIS_META: AnalysisMeta = {
  "asOf": "2026-12-14",
  "legacyAsOf": "2026-12-14",
  "dataAgeDays": 10,
  "stale": false,
  "staleAfterDays": 10,
  "historyOk": true,
  "startDate": "2026-09-14",
  "endDate": "2026-12-14",
  "startLabel": "14 September 2026",
  "endLabel": "14 December 2026",
  "weeksObserved": 14,
  "countriesAnalysed": 27
};
