import type { CountryPrices, LatestEurope } from "../../../models/fuel";
import type { Lang } from "../../../models/i18n";
import { describeMarketDate, marketDate, marketSource } from "../../../models/marketDate";
import type { HomeFreshness } from "../../content/HeroIntro";

export function signed(value: number | null) {
  if (value == null || !Number.isFinite(value)) return null;
  if (Math.abs(value) < 0.0005) return "0.000";
  return `${value > 0 ? "+" : "−"}${Math.abs(value).toFixed(3)}`;
}

type DatingInput = { data: LatestEurope | null; selected: CountryPrices | null; lang: Lang; freshness: HomeFreshness };

export function boardDating(props: DatingInput) {
  const dated = describeMarketDate(marketDate(props.selected, props.data?.as_of), props.lang);
  const source = marketSource(props.selected, props.data, props.lang);
  const shown = props.data && dated.unverified ? { state: "stale" as const, shortLabel: dated.badge } : props.freshness;
  return { dated, source, shown };
}
