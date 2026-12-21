import { countryLabel } from "../../utils/countryLabel";
import { formatDate, formatNumber } from "../../utils/localeFormat";
import { useMemo } from "react";
import type { Lang } from "../../models/i18n";
import { FUEL_TYPES, type CountryPrices, type FuelType, type LatestEurope } from "../../models/fuel";
import type { Trends } from "../../models/trends";
import { getTrendSeries, getWeeklyDeltaEur } from "../../models/trends";
import type { Currency } from "../../models/currency";
import type { FxRates } from "../../utils/currency";
import type { TDict } from "../../locales";
import { fuelLabel, getEurPrice } from "../../utils/fuel";
import { formatFuelPrice } from "../../utils/priceDisplay";
import { getFlagImgUrl, getIso2ForCountry } from "../../utils/countryFlag";
import TripSelect from "../content/TripSelect";
import LoadingRow from "../feedback/LeadingRow";
import type { HomeHeroModel } from "../content/HeroIntro";
import { regionalAmount, regionalDate, regionalDiscoveryLead, regionalFuelForSlot, regionalHistory, regionalLabel, regionalMarket, regionalNames, regionalNotices, regionalScope } from "../../config/regionalNotices";
import { marketDate, describeMarketDate, marketSource } from "../../models/marketDate";

type Props = {
  t: TDict;
  lang: Lang;
  data: LatestEurope | null;
  loading: boolean;
  countries: string[];
  country: string;
  selected: CountryPrices | null;
  fuelType: FuelType;
  setFuelType: (fuel: FuelType) => void;
  setCountry: (country: string) => void;
  currency: Currency;
  fxRates: FxRates | null;
  trends: Trends | null;
  model: HomeHeroModel;
  onCopy: (text: string) => void;
  onShare: (text: string) => void;
};

const QUICK_COUNTRIES = ["Albania", "Kosovo", "Greece", "Italy", "Montenegro", "North Macedonia", "Croatia"];
const W = 720;
const H = 250;
const PX = 10;
const PY = 20;

const copy = {
  en: {
    national: "National reference",
    scope: "Country averages for planning—not guaranteed prices at an individual pump.",
    priceBoard: "Price board",
    history: "Recorded history",
    low: "Period low",
    high: "Period high",
    current: "Last chart reading",
    rank: "Europe rank",
    source: "Source",
    copy: "Copy prices",
    share: "Share snapshot",
    unavailable: "A reliable trend is not available for this market and fuel yet.",
  },
  sq: {
    national: "Vlerë orientuese kombëtare",
    scope: "Mesatare kombëtare për planifikim—jo çmime të garantuara në një pompë të veçantë.",
    priceBoard: "Tabela e çmimeve",
    history: "Historiku i regjistruar",
    low: "Minimumi i periudhës",
    high: "Maksimumi i periudhës",
    current: "Leximi i fundit në grafik",
    rank: "Renditja në Evropë",
    source: "Burimi",
    copy: "Kopjo çmimet",
    share: "Ndaj pamjen",
    unavailable: "Nuk ka ende një trend të besueshëm për këtë treg dhe karburant.",
  },
} as const;

function shortDate(iso: string, lang: Lang) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return formatDate(date, lang, { year: false });
}

export default function FuelPulse({
  t, lang, data, loading, countries, country, selected, fuelType, setFuelType,
  setCountry, currency, fxRates, trends, model, onCopy, onShare,
}: Props) {
  const c = copy[lang];
  const iso2 = getIso2ForCountry(country);
  const available = useMemo(() => new Set(countries), [countries]);
  const quickCountries = useMemo(() => QUICK_COUNTRIES.filter((name) => available.has(name)), [available]);
  const market = regionalMarket(country);
  const regionalRows = useMemo(() => market ? regionalNotices(market) : [], [market]);
  const notice = regionalRows[0];
  const newer = market ? regionalDiscoveryLead(market, notice) : null;
  const regionLabel = notice ? regionalLabel(notice, lang) : lang === "sq" ? "Njoftime të datuara" : "Dated announcements";
  const label = (fuel: FuelType) => {
    const key = regionalFuelForSlot(notice, fuel);
    return key ? regionalNames[key][lang === "sq" ? 1 : 0] : fuelLabel(t, fuel);
  };
  const priceText = (fuel: FuelType) => {
    const key = regionalFuelForSlot(notice, fuel);
    if (market) return notice && key ? `${regionalAmount(notice.prices[key]!, notice.currency, lang)}/L` : null;
    const value = getEurPrice(selected, fuel);
    return value == null ? null : formatFuelPrice(country, value, currency, fxRates, lang);
  };
  const history = useMemo(() => regionalHistory(regionalRows, fuelType), [regionalRows, fuelType]);
  const series = useMemo(() => market ? history.map(point => point.value) : getTrendSeries(trends, country, fuelType), [market, history, trends, country, fuelType]);
  const dates = useMemo(() => market ? history.map(point => point.date) : trends?.dates ?? [], [market, history, trends]);

  const chart = useMemo(() => {
    if (!series || dates.length !== series.length) return null;
    const points = series.map((value, index) => ({ value, index }))
      .filter((point): point is { value: number; index: number } => typeof point.value === "number" && Number.isFinite(point.value));
    if (points.length < 2) return null;
    const min = Math.min(...points.map((point) => point.value));
    const max = Math.max(...points.map((point) => point.value));
    const span = max - min || max * 0.02 || 1;
    const start = Date.parse(dates[points[0].index]);
    const end = Date.parse(dates[points.at(-1)!.index]);
    const x = (index: number) => PX + ((Date.parse(dates[index]) - start) / (end - start || 1)) * (W - PX * 2);
    const y = (value: number) => PY + (1 - (value - min) / span) * (H - PY * 2);
    const line = points.map((point, index) => `${index === 0 ? "M" : "L"}${x(point.index).toFixed(1)},${y(point.value).toFixed(1)}`).join(" ");
    const first = points[0];
    const last = points.at(-1)!;
    return {
      line,
      area: `${line} L${x(last.index).toFixed(1)},${H} L${x(first.index).toFixed(1)},${H} Z`,
      min,
      max,
      last: last.value,
      lastX: x(last.index),
      lastY: y(last.value),
      firstDate: dates[first.index],
      lastDate: dates[last.index],
    };
  }, [series, dates]);

  const format = (value: number | null) => notice && value != null ? regionalAmount(value.toFixed(3), notice.currency, lang) + "/L" : formatFuelPrice(country, value, currency, fxRates, lang);
  const dated = useMemo(() => describeMarketDate(marketDate(selected, data?.as_of), lang), [data?.as_of, lang, selected]);
  const source = useMemo(() => marketSource(selected, data, lang), [data, lang, selected]);
  const shareText = ["Fuel Today | Karburanti Sot", `${countryLabel(country, lang)} · ${market ? regionLabel : c.national} · ${market ? notice ? regionalDate(notice.date, lang) : t.notAvailable : data ? dated.plain : t.notAvailable}`,
    ...FUEL_TYPES.map(fuel => `${label(fuel)}: ${priceText(fuel) ?? t.notAvailable}`),
    ...(market ? notice ? [regionalScope(notice, lang), ...notice.sources.map(item => `${item.publisher}: ${item.url}`), ...(newer ? [newer.url] : [])] : [] : [`${c.source}: ${source.name ?? t.notAvailable}`]),
    "https://karburantisot.com"].join("\n");

  return (
    <section id="price-tool" className="homeFuelPulse" aria-labelledby="home-command-title">
      <header className="homePulseIntro">
        <div><span className="homeEyebrow">{t.homeCommandKicker}</span><h2 id="home-command-title">{t.homeCommandTitle}</h2></div>
        <p>{t.homeCommandSubtitle}</p>
      </header>

      <div className="homePulseShell">
        <div className="homePulseToolbar">
          <div className="homePulseCountry"><span>{market ? regionLabel : c.national}</span><strong>{iso2 ? <img src={getFlagImgUrl(iso2)} alt="" aria-hidden="true" /> : null}{countryLabel(country, lang)}</strong></div>
          <div className="homePulseControls">
            <TripSelect label={t.selectCountry} value={country} options={countries.map((name) => ({ value: name, label: countryLabel(name, lang) }))} onChange={setCountry} />
            <button type="button" className="homePulseUtility" onClick={() => onCopy(shareText)}>{c.copy}</button>
            <button type="button" className="homePulseUtility" onClick={() => onShare(shareText)}>{c.share}</button>
          </div>
        </div>

        <div className="homePulseCountryRail" aria-label={t.selectCountry}>
          {quickCountries.map((name) => {
            const flag = getIso2ForCountry(name);
            return <button key={name} type="button" className={name === country ? "is-active" : ""} aria-pressed={name === country} onClick={() => setCountry(name)}>{flag ? <img src={getFlagImgUrl(flag)} alt="" aria-hidden="true" /> : null}{countryLabel(name, lang)}</button>;
          })}
        </div>

        {loading && !market ? <LoadingRow t={t} /> : (
          <div className="homePulseBody">
            <div className="homePulsePriceBoard">
              <div className="homePulseColumnLabel"><span>{c.priceBoard}</span><span>{market ? `${market === "AL" ? "ALL" : "EUR"} / L` : currency === "local" ? (lang === "sq" ? "Për litër" : "Per litre") : "EUR / L"}</span></div>
              {FUEL_TYPES.map((fuel, index) => {
                const value = priceText(fuel);
                const delta = market ? null : getWeeklyDeltaEur(trends, country, fuel);
                const active = fuel === fuelType;
                return (
                  <button key={fuel} type="button" className={`homePulsePriceRow${active ? " is-active" : ""}`} aria-pressed={active} onClick={() => setFuelType(fuel)}>
                    <span className="homePulsePriceIndex">{String(index + 1).padStart(2, "0")}</span>
                    <span className="homePulsePriceName"><i aria-hidden="true" /><span>{label(fuel)}</span><small>{market ? regionLabel : c.national}</small></span>
                    <strong>{value ?? "—"}</strong>
                    <span className={`homePulseDelta${delta != null && delta > 0 ? " is-up" : ""}`}>{market ? notice && value ? regionalDate(notice.date, lang) : t.notAvailable : delta == null ? t.notAvailable : Math.abs(delta) < 0.0005 ? t.trendFlatWeek : `${delta > 0 ? "+" : "−"}${formatNumber(Math.abs(delta), lang, { min: 3, max: 3 })}`}</span>
                  </button>
                );
              })}
            </div>

            <div className="homePulseChartPanel">
              <div className="homePulseChartHeader"><div><span>{c.history}</span><strong>{label(fuelType)} · {countryLabel(country, lang)}</strong></div>{chart ? <small>{shortDate(chart.firstDate, lang)} — {shortDate(chart.lastDate, lang)}</small> : null}</div>
              {chart ? (
                <>
                  <dl className="homePulseStats">
                    <div><dt>{c.current}</dt><dd>{format(chart.last)}</dd></div>
                    <div><dt>{c.low}</dt><dd>{format(chart.min)}</dd></div>
                    <div><dt>{c.high}</dt><dd>{format(chart.max)}</dd></div>
                    {market ? <div><dt>{lang === "sq" ? "Lexime" : "Readings"}</dt><dd>{history.length}</dd></div> : <div><dt>{c.rank}</dt><dd>{model.rank == null ? t.notAvailable : t.homeGaugeRankValue(model.rank, model.marketTotal)}</dd></div>}
                  </dl>
                  <svg className="homePulseChart" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`${countryLabel(country, lang)} ${label(fuelType)} ${c.history}`}>
                    <defs><linearGradient id="homePulseFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="currentColor" stopOpacity="0.24" /><stop offset="100%" stopColor="currentColor" stopOpacity="0" /></linearGradient></defs>
                    <path d={chart.area} fill="url(#homePulseFill)" /><path d={chart.line} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /><circle cx={chart.lastX} cy={chart.lastY} r="5" fill="currentColor" />
                  </svg>
                </>
              ) : <div className="homePulseUnavailable" role="status"><span aria-hidden="true">∿</span><p>{market && notice ? (lang === "sq" ? "Duhen të paktën dy njoftime të krahasueshme për grafik." : "At least two comparable dated announcements are needed for a chart.") : c.unavailable}</p></div>}
            </div>
          </div>
        )}

        <footer className="homePulseFooter">
          <p>{market ? notice ? regionalScope(notice, lang) : c.unavailable : c.scope}{newer ? <> <a href={newer.url}>{lang === "sq" ? "Njoftim në verifikim" : "Notice awaiting review"}</a></> : null}</p>
          {market ? <p><b>{c.source}:</b> {notice ? <>{notice.sources.map((item, index) => <span key={item.url}>{index > 0 ? " · " : ""}<a href={item.url} target="_blank" rel="noopener noreferrer">{item.publisher} ↗︎</a></span>)} · {regionalDate(notice.date, lang)}</> : t.notAvailable}</p> : <p><b>{c.source}:</b> {source.url ? <a href={source.url} target="_blank" rel="noopener noreferrer">{source.name ?? t.notAvailable} ↗︎</a> : source.name ?? t.notAvailable} · {data ? dated.plain : t.notAvailable}</p>}
        </footer>
      </div>
    </section>
  );
}
