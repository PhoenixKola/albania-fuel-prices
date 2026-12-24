import { Link } from "react-router-dom";
import type { Lang } from "../../../models/i18n";
import { FUEL_TYPES, type CountryPrices, type FuelType, type LatestEurope } from "../../../models/fuel";
import type { TDict } from "../../../locales";
import type { Currency } from "../../../models/currency";
import type { FxRates } from "../../../utils/currency";
import { fuelLabel, getEurPrice } from "../../../utils/fuel";
import { formatFuelPrice } from "../../../utils/priceDisplay";
import { getFlagImgUrl, getIso2ForCountry } from "../../../utils/countryFlag";
import { countryLabel } from "../../../utils/countryLabel";
import { boardDating, signed } from "./boardModel";
import TripSelect from "../../content/TripSelect";
import type { HomeFreshness, HomeHeroModel } from "../../content/HeroIntro";
import { regionalAmount, regionalAuthority, regionalDateRange, regionalDiscoveryLead, regionalFuelForSlot, regionalLabel, regionalMarket, regionalNames, regionalNoticeExpired, regionalNotices } from "../../../config/regionalNotices";

export type StationBoardProps = {
  t: TDict;
  lang: Lang;
  model: HomeHeroModel;
  data: LatestEurope | null;
  loading: boolean;
  selected: CountryPrices | null;
  countries: string[];
  currency: Currency;
  fxRates: FxRates | null;
  freshness: HomeFreshness;
  onSelectCountry: (country: string) => void;
  onSelectFuel: (fuel: FuelType) => void;
};

const copy = {
  en: {
    board: "National reference price",
    market: "Market",
    selected: "Selected",
    notReported: "Not reported",
    rowUnavailable: "Unavailable",
    loading: "Loading prices",
    unavailable: "Prices unavailable",
    dated: "Price date",
    source: "Source",
    rank: "Europe rank",
    versusAverage: "vs Europe avg",
    week: "7-day move",
    unit: "per litre",
  },
  sq: {
    board: "Çmim orientues kombëtar",
    market: "Tregu",
    selected: "Zgjedhur",
    notReported: "Nuk raportohet",
    rowUnavailable: "E padisponueshme",
    loading: "Po ngarkohen çmimet",
    unavailable: "Çmimet nuk janë të disponueshme",
    dated: "Data e çmimit",
    source: "Burimi",
    rank: "Në Evropë",
    versusAverage: "Ndaj mesatares",
    week: "Në 7 ditë",
    unit: "për litër",
  },
} as const;

/** The station's price sign: live DOM text registered to the blank face in the artwork. */
export function StationBoard(props: StationBoardProps) {
  const { t, lang, model, data, loading, selected, countries, currency, fxRates, onSelectCountry, onSelectFuel } = props;
  const c = copy[lang];
  const iso2 = getIso2ForCountry(model.country);
  const { dated, source, shown } = boardDating(props);
  const market = regionalMarket(model.country);
  const notice = market ? regionalNotices(market)[0] : undefined;
  const awaiting = market && regionalDiscoveryLead(market, notice);
  const historical = notice && regionalNoticeExpired(notice);
  const boardLabel = notice ? regionalLabel(notice, lang) : market ? c.unavailable : c.board;
  const busy = !market && loading && !data;

  return (
    <div className="lrBoard" role="group" aria-label={`${boardLabel}: ${countryLabel(model.country, lang)}`} aria-busy={busy || undefined}>
      <div className="lrBoardHead">
        <div className="lrBoardMarket">
          <span className="lrBoardKicker">{boardLabel}</span>
          <div className="lrBoardCountry">
            {iso2 ? <img src={getFlagImgUrl(iso2)} alt="" aria-hidden="true" width={24} height={17} /> : null}
            <TripSelect label={c.market} value={model.country} options={countries.map((country) => ({ value: country, label: countryLabel(country, lang) }))} onChange={onSelectCountry} />
          </div>
        </div>
        <span className={`lrBoardBadge lrBoardBadge-${busy || market ? "unknown" : shown.state}`}>{notice ? <time dateTime={notice.date}>{regionalDateRange(notice, lang)}</time> : market ? "—" : busy ? "…" : shown.shortLabel}</span>
      </div>

      <div className="lrBoardRows">
        {FUEL_TYPES.map((fuel) => {
          const value = getEurPrice(selected, fuel);
          const regionalFuel = regionalFuelForSlot(notice, fuel);
          const reportedAmount = regionalFuel && notice?.prices[regionalFuel];
          const active = fuel === model.fuelType;
          return (
            <button key={fuel} type="button" className={`lrBoardRow${active ? " is-selected" : ""}`} aria-pressed={active} onClick={() => onSelectFuel(fuel)}>
              <span className="lrBoardGrade">
                <i aria-hidden="true" />
                <span className="lrBoardGradeText">{regionalFuel ? regionalNames[regionalFuel][lang === "sq" ? 1 : 0] : fuelLabel(t, fuel)}</span>
                {active ? <small className="lrBoardSelected">{c.selected}</small> : null}
              </span>
              <strong key={`${model.country}|${fuel}|${currency}`} className="lrBoardValue">
                {notice && reportedAmount ? `${regionalAmount(reportedAmount, notice.currency, lang)}/L` : busy ? <span className="lrBoardPending">{c.loading}</span> : value == null || market ? <span className="lrBoardMissing">— <small>{data || market ? c.notReported : c.rowUnavailable}</small></span> : formatFuelPrice(model.country, value, currency, fxRates, lang)}
              </strong>
            </button>
          );
        })}
      </div>

      {market ? <p className="lrBoardFoot">
        <span>{awaiting ? (lang === "sq" ? "Njoftim i ri në verifikim." : "New notice awaiting review.") : historical ? (lang === "sq" ? "Njoftimi ka skaduar." : "Notice expired.") : notice?.daily ? (lang === "sq" ? "Vetëm për periudhën e shënuar." : "For the stated dates only.") : lang === "sq" ? "Vlefshmëria nuk është konfirmuar." : "Current validity unconfirmed."}</span>
        <Link to={`/fuel-prices/${market === "AL" ? "albania" : "kosovo"}`}>{lang === "sq" ? "Burimet dhe hollësitë" : "Sources and details"}</Link>
        {!notice && <a href={regionalAuthority[market].url}>{regionalAuthority[market].name}</a>}
      </p> : <p className="lrBoardFoot">
        <span><b>{data ? dated.label : c.dated}</b> {data ? dated.value : busy ? "…" : c.unavailable}</span>
        <span><b>{c.source}</b> {source.url ? <a href={source.url} target="_blank" rel="noopener noreferrer">{source.name ?? t.notAvailable}<span aria-hidden="true"> ↗︎</span></a> : source.name ?? t.notAvailable}</span>
      </p>}
    </div>
  );
}

/** Market signals, hung under the sign on wide screens and folded into the board on phones. */
export function StationSignals({ t, lang, model, pending = false }: Pick<StationBoardProps, "t" | "lang" | "model"> & { pending?: boolean }) {
  if (regionalMarket(model.country)) return null;
  const c = copy[lang];
  const average = signed(model.averageDifference, lang);
  const week = signed(model.weeklyDelta, lang);
  const valueKey = `${model.country}|${model.fuelType}`;
  const missing = pending ? "…" : t.notAvailable;
  return (
    <dl className="lrSignals">
      <div><dt>{c.rank}</dt><dd key={valueKey}>{model.rank == null ? missing : t.homeGaugeRankValue(model.rank, model.marketTotal)}</dd></div>
      <div><dt>{c.versusAverage}</dt><dd key={valueKey} className={model.averageDifference == null ? "" : model.averageDifference <= 0 ? "is-good" : "is-warm"}>{average == null ? missing : `${average} EUR/L`}</dd></div>
      <div><dt>{c.week}</dt><dd key={valueKey} className={model.weeklyDelta == null ? "" : model.weeklyDelta <= 0 ? "is-good" : "is-warm"}>{week == null ? missing : Math.abs(model.weeklyDelta ?? 1) < 0.0005 ? t.homeGaugeWeekFlat : `${week} EUR/L`}</dd></div>
    </dl>
  );
}
