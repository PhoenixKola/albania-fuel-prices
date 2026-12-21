import type { Lang } from "../models/i18n";
import type { Currency } from "../models/currency";
import type { FxRates } from "./currency";
import { convertEur, getCurrencyForCountry, hasRate } from "./currency";
import { formatMoney } from "./money";

export function formatFuelPrice(
  countryName: string,
  eurPrice: number | null | undefined,
  mode: Currency,
  rates: FxRates | null,
  lang: Lang = "en"
) {
  const localCurrency = getCurrencyForCountry(countryName);
  const canLocal = hasRate(localCurrency, rates);

  const effective: Currency = mode === "local" && canLocal ? "local" : "eur";

  if (effective === "eur") return formatMoney(eurPrice ?? null, "EUR", lang);

  const local = convertEur(eurPrice ?? null, localCurrency, rates);
  return formatMoney(local, localCurrency, lang);
}