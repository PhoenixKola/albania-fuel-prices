import { useMemo, useState } from "react";
import type { LatestEurope, FuelType } from "../../models/fuel";
import type { TDict } from "../../locales";
import type { Lang } from "../../models/i18n";
import { countryLabel } from "../../utils/countryLabel";
import CountryFlag from "../ui/CountryFlag";
import Chip from "../ui/Chip";
import { getEurPrice, fuelLabel } from "../../utils/fuel";
import type { Currency } from "../../models/currency";
import type { Trends } from "../../models/trends";
import { formatFuelPrice } from "../../utils/priceDisplay";
import type { FxRates } from "../../utils/currency";
import CompareTrendChart from "./CompareTrendChart";
import TripSelect from "../content/TripSelect";

type Props = {
  t: TDict;
  lang: Lang;
  data: LatestEurope | null;
  watchlist: string[];
  has: Set<string>;
  current: string;
  onAdd: (country: string) => void;
  onRemove: (country: string) => void;
  onOpen: (country: string) => void;
  fuelType: FuelType;
  currency: Currency;
  fxRates: FxRates | null;
  trends: Trends | null;
};

export default function WatchlistCard({
  t,
  lang,
  data,
  watchlist,
  has,
  current,
  onAdd,
  onRemove,
  onOpen,
  fuelType,
  currency,
  fxRates,
  trends,
}: Props) {
  const countries = useMemo(() => data?.countries?.map((c) => c.country).sort((a, b) => a.localeCompare(b)) ?? [], [data]);
  const [chosenCountry, setCountryToAdd] = useState(current);
  const countryToAdd = chosenCountry || current;

  const rows =
    data?.countries
      ?.filter((c) => watchlist.includes(c.country))
      .map((c) => {
        const eur = getEurPrice(c, fuelType);
        return { country: c.country, eur };
      }) ?? [];

  rows.sort((a, b) => (a.eur ?? Infinity) - (b.eur ?? Infinity));

  const selectedAlreadySaved = has.has(countryToAdd);

  return (
    <div className="card watchlistCard">
      <div className="watchlistTop">
        <div className="watchlistTopRow">
          <div className="watchlistTopText">
            <div className="watchlistTitleWrap">
              <h1 className="watchlistTitle">{t.compareCountriesTitle}</h1>
              <div className="watchlistSub">{t.compareCountriesIntro}</div>
            </div>
          </div>
        </div>

        <p className="tinyNote" style={{ marginTop: 10, lineHeight: 1.7 }}>
          {t.watchlistGuidance}
        </p>

        <div className="watchlistAddPanel">
          <TripSelect className="watchlistAddField" label={t.selectCountry} value={countryToAdd} options={countries.map((country) => ({ value: country, label: countryLabel(country, lang) }))} onChange={setCountryToAdd} />
          <button
            className="btn btn-primary watchlistAddBtn"
            type="button"
            onClick={() => onAdd(countryToAdd)}
            disabled={!countryToAdd || selectedAlreadySaved}
          >
            {selectedAlreadySaved ? (lang === "sq" ? "Është shtuar" : "Already added") : (lang === "sq" ? "Shto në krahasim" : "Add to comparison")}
          </button>
        </div>

        {watchlist.length ? <div className="watchlistStats">
          <div className="watchlistStat">
            <div className="watchlistStatLabel">{t.watchlist}</div>
            <div className="watchlistStatValue">{watchlist.length}</div>
          </div>

          <div className="watchlistStat">
            <div className="watchlistStatLabel">{t.compare}</div>
            <div className="watchlistStatValue">{rows.length}</div>
          </div>

          <div className="watchlistStat">
            <div className="watchlistStatLabel">{fuelLabel(t, fuelType)}</div>
            <div className="watchlistStatValue watchlistStatValueText">{countryLabel(current, lang)}</div>
          </div>
        </div> : null}
      </div>

      <div className="body watchlistBody">
        <div className="watchlistChipSection">
          {watchlist.length === 0 ? (
            <div className="mutedBox">{t.emptyWatchlist}</div>
          ) : (
            <div className="chipRow watchlistChipRow">
              {watchlist.map((c) => (
                <Chip
                  key={c}
                  label={countryLabel(c, lang)}
                  icon={<CountryFlag country={c} />}
                  active={c === current}
                  onClick={() => onOpen(c)}
                  onRemove={() => onRemove(c)}
                />
              ))}
            </div>
          )}
        </div>

        {watchlist.length ? (
          <div className="tableWrap watchlistTableWrap">
            <div className="tableTitle">{t.compare}</div>

            <CompareTrendChart lang={lang} trends={trends} countries={rows.map((row) => row.country)} fuelType={fuelType} />

            <div className="table watchlistTable">
              {rows.map((r, index) => (
                <button
                  key={r.country}
                  className="watchlistRow"
                  type="button"
                  onClick={() => onOpen(r.country)}
                >
                  <div className="watchlistRowLeft">
                    <div className="watchlistRank">{index + 1}</div>

                    <div className="watchlistRowText">
                      <div className="watchlistRowName">
                        <CountryFlag country={r.country} /> {countryLabel(r.country, lang)}
                      </div>
                      <div className="watchlistRowMeta">
                        {r.country === current ? (
                          <span className="watchlistCurrentPill">{t.rankingsYou}</span>
                        ) : (
                          <span className="watchlistMutedMeta">{fuelLabel(t, fuelType)}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="watchlistRowRight">
                    <div className="watchlistPricePill">
                      {formatFuelPrice(r.country, r.eur, currency, fxRates, lang)}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
