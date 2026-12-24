import { readFileSync } from "node:fs";
import { resolveWebReference } from "../../src/models/webReference";
import type { RegionalNotice } from "../../../ingest/v2/regional";

function data(file: string) {
  return JSON.parse(readFileSync("../data/v2/" + file + ".json","utf8"));
}
// Matches the fixed browser clock in the specs, so a newer bulletin week is ignored on both sides.
export const TEST_NOW = new Date("2026-12-17T12:00:00Z");
const WEB_REFERENCE = resolveWebReference([], data("eu-weekly"), TEST_NOW);
// The site bundles the accepted bulletin and dated notices. Only FX is mocked (100 ALL/EUR).
export const notice = (data("regional").notices as RegionalNotice[]).find(row => row.market === "AL")!;
export const diesel = Number(notice.prices.diesel);
export const greece = WEB_REFERENCE.countries.find(row => row.country === "Greece")!;
export const FAR_FUTURE = new Date("2035-01-01T12:00:00Z");
export const greeceNewest = resolveWebReference([], data("eu-weekly"), FAR_FUTURE).countries.find(row => row.country === "Greece")!;
export const euros = (amount: number) => new Intl.NumberFormat("en-GB", { style: "currency", currency: "EUR" }).format(amount);
export const roundTrip = 14 * diesel / 100 + 28 * greece.diesel_eur!;
