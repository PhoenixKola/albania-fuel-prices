import type { Lang } from "../models/i18n";
import { formatCurrency, formatNumber } from "./localeFormat";

export function formatMoneyEUR(v: number | null, lang: Lang = "en") {
  return v == null ? "—" : formatCurrency(v, "EUR", lang);
}

export function formatMoneyALL(v: number | null, lang: Lang = "en") {
  return v == null ? "—" : `${formatNumber(v, lang, { max: 0 })} ${lang === "sq" ? "lekë" : "ALL"}`;
}

export function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}
