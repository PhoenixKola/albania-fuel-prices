import type { Lang } from "../models/i18n";

// Chromium ships no Albanian locale data, so "sq-AL" silently falls back to the
// visitor's own locale. Numbers and month names are therefore spelled out here.
const SQ_LONG = ["janar", "shkurt", "mars", "prill", "maj", "qershor", "korrik", "gusht", "shtator", "tetor", "nëntor", "dhjetor"];
const SQ_SHORT = ["jan", "shk", "mar", "pri", "maj", "qer", "kor", "gsh", "sht", "tet", "nën", "dhj"];

type NumberStyle = { min?: number; max?: number; signed?: boolean };

export function formatNumber(value: number, lang: Lang, { min = 0, max = 2, signed = false }: NumberStyle = {}) {
  const text = new Intl.NumberFormat(lang === "sq" ? "fr-FR" : "en-GB", {
    minimumFractionDigits: min, maximumFractionDigits: Math.max(min, max), signDisplay: signed ? "exceptZero" : "auto",
  }).format(value);
  return lang === "sq" ? text.replace(/\u202f/g, "\u00a0") : text;
}

export function formatCurrency(value: number, currency: string, lang: Lang, { min = 2, max = 2, signed = false }: NumberStyle = {}) {
  if (currency === "ALL") return `${formatNumber(value, lang, { max: 0, signed })}\u00a0${lang === "sq" ? "lekë" : "ALL"}`;
  if (lang === "sq") {
    const unit = currency === "EUR" ? "€" : currency;
    return `${formatNumber(value, lang, { min, max, signed })}\u00a0${unit}`;
  }
  return new Intl.NumberFormat("en-GB", {
    style: "currency", currency, minimumFractionDigits: min, maximumFractionDigits: Math.max(min, max), signDisplay: signed ? "exceptZero" : "auto",
  }).format(value);
}

type DateStyle = { month?: "short" | "long"; year?: boolean; timeZone?: string };

/** Accepts a calendar date (2026-12-14) or a full timestamp. Unreadable input is returned unchanged. */
export function formatDate(value: string | Date, lang: Lang, { month = "short", year = true, timeZone = "UTC" }: DateStyle = {}) {
  const date = value instanceof Date ? value : new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00Z` : value);
  if (Number.isNaN(date.getTime())) return String(value);
  if (lang === "en") {
    return new Intl.DateTimeFormat("en-GB", { day: "numeric", month, ...(year ? { year: "numeric" } : {}), timeZone }).format(date);
  }
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone }).format(date).split("-").map(Number);
  return `${d} ${(month === "long" ? SQ_LONG : SQ_SHORT)[m - 1]}${year ? ` ${y}` : ""}`;
}

export function formatTime(value: Date, timeZone: string) {
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone, timeZoneName: "short" }).format(value);
}
