import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type { LatestEurope, FuelType } from "../../models/fuel";
import type { TDict } from "../../locales";
import type { Lang } from "../../models/i18n";
import { countryLabel } from "../../utils/countryLabel";
import { formatNumber } from "../../utils/localeFormat";
import CountryFlag from "../ui/CountryFlag";
import type { Trends } from "../../models/trends";
import { getTrendSeries, getWeeklyDeltaEur } from "../../models/trends";
import { FUEL_TYPES } from "../../models/fuel";
import { fuelLabel } from "../../utils/fuel";
import type { Currency } from "../../models/currency";
import { formatFuelPrice } from "../../utils/priceDisplay";
import type { FxRates } from "../../utils/currency";
import { excludedMarkets, marketAverage, rankableMarkets, type RankedMarket } from "../../models/marketRanking";
import Sparkline from "./Sparkline";

type Props = {
  t: TDict;
  lang: Lang;
  data: LatestEurope | null;
  fuelType: FuelType;
  setFuelType: (v: FuelType) => void;
  currency: Currency;
  onOpen: (country: string) => void;
  /** The country page for a row, when one exists; rows with a page render as crawlable links. */
  countryHref: (country: string) => string | null;
  fxRates: FxRates | null;
  trends: Trends | null;
  currentCountry?: string;
};

const COLLAPSED_ROWS = 12;

export default function RankingCard({ t, lang, data, fuelType, setFuelType, currency, fxRates, trends, onOpen, countryHref, currentCountry }: Props) {
  const [expanded, setExpanded] = useState(false);

  const { europe, global, excluded, average } = useMemo(() => {
    const asRow = (m: RankedMarket) => ({ country: m.country, eur: m.price });
    const europeMarkets = rankableMarkets(data, fuelType);
    return {
      europe: europeMarkets.map(asRow),
      global: rankableMarkets(data, fuelType, "global").map(asRow),
      excluded: excludedMarkets(data, fuelType),
      average: marketAverage(europeMarkets),
    };
  }, [data, fuelType]);

  const cheapest = europe[0] ?? null;
  const expensive = europe[europe.length - 1] ?? null;

  const fmt = (countryName: string, v: number | null) => formatFuelPrice(countryName, v, currency, fxRates, lang);
  const digits = (value: number) => formatNumber(value, lang, { min: 3, max: 3 });

  const visible = expanded ? europe : europe.slice(0, COLLAPSED_ROWS);
  const maxEur = expensive?.eur ?? 1;

  const renderRow = (r: { country: string; eur: number }, rank: number) => {
    const isCurrent = r.country === currentCountry;
    const weeklyDelta = getWeeklyDeltaEur(trends, r.country, fuelType);
    const series = getTrendSeries(trends, r.country, fuelType);
    const tone = weeklyDelta == null || Math.abs(weeklyDelta) < 0.0005 ? "flat" : weeklyDelta > 0 ? "up" : "down";
    const barPct = Math.max(4, Math.round((r.eur / maxEur) * 100));

    const href = countryHref(r.country);
    const rowProps = { className: `rankingTableRow ${isCurrent ? "rankingTableRowCurrent" : ""}`, onClick: () => onOpen(r.country) };
    const cells = (
      <>
        <span className="rankingTableRank">{rank}</span>
        <span className="rankingTableName">
          <CountryFlag country={r.country} />
          <span>{countryLabel(r.country, lang)}</span>
          {isCurrent ? <span className="youChip">{t.rankingsYou}</span> : null}
        </span>
        <span className="rankingTableBarTrack" aria-hidden="true">
          <span className="rankingTableBarFill" style={{ width: `${barPct}%` }} />
        </span>
        <span className="rankingTableSpark">{series ? <Sparkline values={series} tone={tone} width={72} height={22} /> : null}</span>
        <span className={`rankingTableDelta delta ${tone === "flat" ? "deltaFlat" : tone === "up" ? "deltaUp" : "deltaDown"}`}>
          {weeklyDelta == null ? "—" : Math.abs(weeklyDelta) < 0.0005 ? digits(0) : `${weeklyDelta > 0 ? "+" : "−"}${digits(Math.abs(weeklyDelta))}`}
        </span>
        <span className="rankingTablePrice">{fmt(r.country, r.eur)}</span>
      </>
    );
    return href
      ? <Link key={r.country} to={href} {...rowProps}>{cells}</Link>
      : <button key={r.country} type="button" {...rowProps}>{cells}</button>;
  };

  return (
    <div className="card rankingCard">
      <div className="rankingTop">
        <h1 className="rankingTitle">{t.rankings}</h1>
        <div className="rankingSub">{t.rankingsTableNote}</div>

        <div className="segRow rankingSegRow">
          {FUEL_TYPES.map((ft) => (
            <button
              key={ft}
              type="button"
              className={`seg ${ft === fuelType ? "segActive" : ""}`}
              onClick={() => setFuelType(ft)}
            >
              {fuelLabel(t, ft)}
            </button>
          ))}
        </div>

        <div className="rankingSummaryRow">
          <div className="rankingSummaryItem">
            <span className="rankingSummaryLabel">{t.cheapest}</span>
            <span className="rankingSummaryValue">
              {cheapest ? <><CountryFlag country={cheapest.country} />{" "}{countryLabel(cheapest.country, lang)}</> : "—"}
            </span>
          </div>

          <div className="rankingSummaryItem">
            <span className="rankingSummaryLabel">{t.rankingsEuropeAverage}</span>
            <span className="rankingSummaryValue">{average != null ? `${digits(average)} EUR/L` : "—"}</span>
          </div>

          <div className="rankingSummaryItem">
            <span className="rankingSummaryLabel">{t.mostExpensive}</span>
            <span className="rankingSummaryValue">
              {expensive ? <><CountryFlag country={expensive.country} />{" "}{countryLabel(expensive.country, lang)}</> : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className="body rankingBody">
        <div className="rankingTableHeader" aria-hidden="true">
          <span className="rankingTableRank">#</span>
          <span className="rankingTableName">{t.rankingsCountryCol}</span>
          <span className="rankingTableBarTrack" />
          <span className="rankingTableSpark">{t.rankingsTrendCol}</span>
          <span className="rankingTableDelta">{t.rankingsWeekCol}</span>
          <span className="rankingTablePrice">{t.rankingsPriceCol}</span>
        </div>

        <div className="rankingTable">
          {visible.map((r, i) => renderRow(r, i + 1))}
        </div>

        {europe.length > COLLAPSED_ROWS ? (
          <button className="btn btn-ghost rankingExpandBtn" type="button" onClick={() => setExpanded((p) => !p)}>
            {expanded ? t.rankingsShowLess : t.rankingsShowAll(europe.length)}
          </button>
        ) : null}

        {excluded.length ? <p className="rankingGlobalNote rankingExcludedNote">{t.rankingsExcludedNote(excluded.map((name) => countryLabel(name, lang)).join(", "))}</p> : null}

        {global.length ? (
          <>
            <div className="rankingGlobalHeading">
              <span>{t.rankingsGlobalTitle}</span>
              <span className="rankingGlobalNote">{t.rankingsGlobalNote}</span>
            </div>
            <div className="rankingGlobalWrap">
              {global.map((r) => (
                <button key={r.country} type="button" className="countryChip rankingGlobalChip" onClick={() => onOpen(r.country)}>
                  <CountryFlag country={r.country} />
                  {countryLabel(r.country, lang)}
                  <span className="rankingGlobalPrice">{fmt(r.country, r.eur)}</span>
                </button>
              ))}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
