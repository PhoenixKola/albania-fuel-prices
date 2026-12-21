/**
 * Build step 1: compute the site's analysis once from the accepted European
 * Commission Weekly Oil Bulletin series and write it to src/generated/ as
 * plain TypeScript modules, so the prerendered HTML and the React app show
 * exactly the same text.
 *
 * Run: npx tsx scripts/generateAnalysis.ts
 */

import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { COUNTRY_EDITORIAL } from "../src/config/countryContent";
import { EU_REFERENCE_STALE_DAYS, isEuReferenceMarket, type EuWeeklyFile } from "../src/models/webReference";
import { renderCountryWeekly, renderHomeWeekly, renderWeeklyReport, weeklyContext } from "./weeklyAnalysis";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = resolve(__dirname, "../src/generated");
const DATA_DIR = resolve(__dirname, "../../data");

/** Pages with an official-decision module stay indexable without a national reference. */
const OFFICIAL_MODULE_SLUGS = ["albania", "kosovo"];

const HEADER = `/**
 * GENERATED FILE — do not edit by hand.
 * Produced by scripts/generateAnalysis.ts from data/v2/eu-weekly.json on each build.
 */\n\n`;

function main() {
  const bulletin = JSON.parse(readFileSync(resolve(DATA_DIR, "v2/eu-weekly.json"), "utf-8")) as EuWeeklyFile;
  // The legacy file is read only for its date marker; its values are not used.
  const legacyAsOf = String(JSON.parse(readFileSync(resolve(DATA_DIR, "latest.json"), "utf-8")).as_of ?? "");
  const ctx = weeklyContext(bulletin);
  const asOf = ctx.latest?.as_of ?? "";
  const today = new Date().toISOString().slice(0, 10);
  const dataAgeDays = asOf ? Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${asOf}T00:00:00Z`)) / 86_400_000) : 0;
  const stale = !asOf || dataAgeDays > EU_REFERENCE_STALE_DAYS;
  if (!ctx.ok) console.warn("⚠ generateAnalysis: no accepted EU Weekly Oil Bulletin week — generating empty analysis modules.");
  if (stale && asOf) console.warn(`⚠ generateAnalysis: newest EU week is ${asOf} (${dataAgeDays} days old); pages will mark it delayed.`);

  mkdirSync(OUT_DIR, { recursive: true });
  const slugByCountry = new Map(COUNTRY_EDITORIAL.map((c) => [c.dataCountryName, c.slug]));

  const countryEntries = COUNTRY_EDITORIAL.map((c) => `  ${JSON.stringify(c.slug)}: { en: ${JSON.stringify(renderCountryWeekly(ctx, c))}, sq: ${JSON.stringify(renderCountryWeekly(ctx, c, "sq"))} },`).join("\n");
  writeFileSync(resolve(OUT_DIR, "countryAnalysis.ts"),
    `${HEADER}export const COUNTRY_ANALYSIS_HTML: Record<string, { en: string; sq: string }> = {\n${countryEntries}\n};\n\nexport function getCountryAnalysis(slug: string, lang: "en" | "sq" = "en"): string {\n  return COUNTRY_ANALYSIS_HTML[slug]?.[lang] ?? "";\n}\n`, "utf-8");

  writeFileSync(resolve(OUT_DIR, "homeSummary.ts"),
    `${HEADER}export const HOME_SUMMARY_HTML = { en: ${JSON.stringify(renderHomeWeekly(ctx, "en"))}, sq: ${JSON.stringify(renderHomeWeekly(ctx, "sq"))} } as const;\n`, "utf-8");

  writeFileSync(resolve(OUT_DIR, "marketReport.ts"),
    `${HEADER}export const MARKET_REPORT_HTML = { en: ${JSON.stringify(renderWeeklyReport(ctx, slugByCountry))}, sq: ${JSON.stringify(renderWeeklyReport(ctx, slugByCountry, "sq"))} } as const;\n`, "utf-8");

  // Index a country page only if it shows a licensed reference or an official decision module.
  const indexable = COUNTRY_EDITORIAL.filter((c) =>
    OFFICIAL_MODULE_SLUGS.includes(c.slug) || (isEuReferenceMarket(c.dataCountryName) && ctx.latest && Object.values(ctx.latest.countries).length && renderCountryWeekly(ctx, c)),
  ).map((c) => c.slug);
  const excluded = COUNTRY_EDITORIAL.filter((c) => !indexable.includes(c.slug)).map((c) => c.slug);
  if (excluded.length) console.log(`  ↳ noindex (no licensed reference or official module): ${excluded.join(", ")}`);
  writeFileSync(resolve(OUT_DIR, "indexableCountries.ts"),
    `${HEADER}/** Country slugs with a licensed reference or an official decision module. Others are noindexed. */\nexport const INDEXABLE_COUNTRY_SLUGS: string[] = ${JSON.stringify(indexable, null, 2)};\n\nexport function isCountryIndexable(slug: string): boolean {\n  return INDEXABLE_COUNTRY_SLUGS.includes(slug);\n}\n`, "utf-8");

  const meta = {
    asOf,
    legacyAsOf,
    dataAgeDays,
    stale,
    staleAfterDays: EU_REFERENCE_STALE_DAYS,
    historyOk: ctx.weeks.length >= 2,
    startDate: ctx.weeks.at(-1)?.as_of ?? "",
    endDate: asOf,
    startLabel: ctx.startLabel,
    endLabel: ctx.endLabel,
    weeksObserved: ctx.weeks.length,
    countriesAnalysed: ctx.latest ? Object.keys(ctx.latest.countries).length : 0,
  };
  writeFileSync(resolve(OUT_DIR, "analysisMeta.ts"),
    `${HEADER}export type AnalysisMeta = {\n  /** Newest accepted Commission week. */\n  asOf: string;\n  /** Frozen legacy feed date; the data-as-of marker contract for installed apps. */\n  legacyAsOf: string;\n  dataAgeDays: number;\n  stale: boolean;\n  staleAfterDays: number;\n  historyOk: boolean;\n  startDate: string;\n  endDate: string;\n  startLabel: string;\n  endLabel: string;\n  weeksObserved: number;\n  countriesAnalysed: number;\n};\n\nexport const ANALYSIS_META: AnalysisMeta = ${JSON.stringify(meta, null, 2)};\n`, "utf-8");

  console.log(`✓ Generated analysis: ${ctx.weeks.length} EU weeks, ${meta.countriesAnalysed} member states, newest week ${asOf || "unknown"}${stale ? ` (delayed: ${dataAgeDays}d)` : ""}`);
}

main();
