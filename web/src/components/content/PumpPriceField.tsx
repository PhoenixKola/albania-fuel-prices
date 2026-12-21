import { useState } from "react";
import type { Lang } from "../../models/i18n";
import { formatDate, formatNumber } from "../../utils/localeFormat";
import { regionalAmount, regionalDateRange, type ResolvedRegionalPrice } from "../../config/regionalNotices";
import { MAX_USER_PRICE, positiveNumber } from "../../utils/trip";

const copy = {
  en: {
    label: "Pump price",
    lastKnown: (amount: string, date: string) => `Last known price: ${amount}/L, ${date}. Change it to the price you see at the pump.`,
    dated: (amount: string, date: string) => `Dated notice: ${amount}/L, ${date}. Change it if your pump shows another price.`,
    reference: (date: string) => `EU weekly reference, ${date}. Change it if your pump shows another price.`,
    own: "Using your own price.", reset: "Use the reference price",
    missing: "No reference price for this fuel. Enter the price you see at the pump.",
  },
  sq: {
    label: "Çmimi në pompë",
    lastKnown: (amount: string, date: string) => `Çmimi i fundit i njohur: ${amount}/L, ${date}. Ndryshoje me çmimin që sheh në pompë.`,
    dated: (amount: string, date: string) => `Njoftim i datuar: ${amount}/L, ${date}. Ndryshoje nëse pompa ka çmim tjetër.`,
    reference: (date: string) => `Referenca javore e BE-së, ${date}. Ndryshoje nëse pompa ka çmim tjetër.`,
    own: "Po përdoret çmimi yt.", reset: "Përdor çmimin orientues",
    missing: "Nuk ka çmim orientues për këtë karburant. Shkruaj çmimin që sheh në pompë.",
  },
} as const;

type Props = {
  lang: Lang;
  country: string;
  allPerEur: number;
  /** The visitor's own price in EUR/L, or null while the reference is used. */
  own: number | null;
  regional: ResolvedRegionalPrice | null;
  referenceEur: number | null;
  referenceDate?: string | null;
  onChange: (eur: number | null) => void;
  className?: string;
};

/** Editable litre price, typed in lek for Albania and in euro elsewhere. */
export default function PumpPriceField({ lang, country, allPerEur, own, regional, referenceEur, referenceDate, onChange, className = "" }: Props) {
  const c = copy[lang];
  const [draft, setDraft] = useState<string | null>(null);
  const lek = country === "Albania";
  const rate = lek ? allPerEur : 1;
  const show = (eur: number | null) => eur == null ? "" : formatNumber(eur * rate, lang, lek ? { max: 1 } : { min: 2, max: 3 });
  const value = draft ?? show(own ?? regional?.eur ?? referenceEur);
  const invalid = draft !== null && draft !== "" && positiveNumber(draft, MAX_USER_PRICE * rate) === null;
  const amount = regional && regionalAmount(String(regional.amount), regional.notice.currency, lang);
  const date = regional && regionalDateRange(regional.notice, lang);
  return <div className={`pumpPrice ${className}`.trim()}>
    <label>
      <span>{c.label} ({lek ? (lang === "sq" ? "lekë" : "ALL") : "EUR"}/L)</span>
      <input inputMode="decimal" autoComplete="off" value={value} aria-invalid={invalid || undefined}
        onChange={event => {
          setDraft(event.target.value);
          const typed = positiveNumber(event.target.value, MAX_USER_PRICE * rate);
          onChange(typed === null || typed / rate < 0.1 ? null : typed / rate);
        }}
        onBlur={() => setDraft(null)} />
    </label>
    <small>{own !== null
      ? <>{c.own}{regional || referenceEur !== null ? <> <button type="button" onClick={() => { setDraft(null); onChange(null); }}>{c.reset}</button></> : null}</>
      : regional ? (regional.lastKnown ? c.lastKnown : c.dated)(amount!, date!)
        : referenceEur !== null ? c.reference(referenceDate ? formatDate(referenceDate, lang) : "—") : c.missing}</small>
  </div>;
}
