import { regionalAmount, regionalFuelForSlot, regionalNoticeExpired, regionalNotices } from "./regionalNotices";
import type { RegionalNotice } from "../../../ingest/v2/regional";
import type { FuelType } from "../models/fuel";

export const SR_KOSOVO_PATH = "/sr/cene-goriva-kosovo";
export const SR_KOSOVO_PUBLISHED = "2026-12-28";
export const SR_KOSOVO_TITLE = "Cene goriva na Kosovu | Dizel, benzin i gas u evrima";
export const SR_KOSOVO_DESCRIPTION = "Poslednje objavljene cene dizela, benzina i gasa na Kosovu u evrima po litru, sa datumom, izvorom i troškom točenja 50 litara.";

const MONTHS = ["januar", "februar", "mart", "april", "maj", "jun", "jul", "avgust", "septembar", "oktobar", "novembar", "decembar"];
const srDay = (date: string) => {
  const [year, month, day] = date.split("-").map(Number);
  return `${day}. ${MONTHS[month - 1]} ${year}.`;
};
export const srDate = (row: Pick<RegionalNotice, "date" | "through">) => row.through ? `${srDay(row.date)} – ${srDay(row.through)}` : srDay(row.date);
const shortDay = (date: string) => date.split("-").map(Number).reverse().join(".") + ".";
export const srShortDate = (row: Pick<RegionalNotice, "date" | "through">) => row.through ? `${shortDay(row.date)} – ${shortDay(row.through)}` : shortDay(row.date);

/** Albanian and Serbian both write a decimal comma. */
export const srAmount = (amount: string, volume = 1) => regionalAmount(amount, "EUR", "sq", volume);

const FUELS = [["diesel", "Dizel"], ["gasoline95", "Benzin"], ["lpg", "Gas"]] as const satisfies readonly (readonly [FuelType, string])[];
const GRADE_NOTES: Record<string, string> = { gasoline: "Oktanska vrednost nije navedena u objavi.", gas: "Vrsta gasa nije navedena u objavi." };

export function srPrices(row: RegionalNotice) {
  return FUELS.flatMap(([slot, label]) => {
    const key = regionalFuelForSlot(row, slot);
    const amount = key && row.prices[key];
    return amount ? [{ slot, label, amount, note: GRADE_NOTES[key] ?? null }] : [];
  });
}

export function srKosovoAnswer(now = Date.now()) {
  const row = regionalNotices("XK", now)[0];
  if (!row) return "Trenutno nemamo objavljenu cenu sa potvrđenim izvorom. Proverite cenu na pumpi.";
  const prices = srPrices(row).map(price => `${price.label.toLowerCase()} ${srAmount(price.amount)}`).join(", ");
  return `Poslednja objava koju imamo (${srDate(row)}): ${prices} po litru. ${regionalNoticeExpired(row, now) ? "Objava važi samo za navedeni datum, pa današnja cena može biti drugačija." : "Cena na pumpi može biti drugačija."}`;
}
