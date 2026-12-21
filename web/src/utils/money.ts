import type { Lang } from "../models/i18n";
import { formatCurrency } from "./localeFormat";

export function formatMoney(v: number | null | undefined, currency: string, lang: Lang = "en") {
  return v == null || !Number.isFinite(v) ? "—" : formatCurrency(v, currency, lang);
}

/** Litre prices keep three decimals: "€1.848" in English, "1,848 €" in Albanian. */
export function litrePrice(v: number, lang: Lang) {
  return formatCurrency(v, "EUR", lang, { min: 3, max: 3 });
}
