import { holidayBulletinNote } from "../models/webReference";
import { formatDate } from "../utils/localeFormat";
import NoticeShare from "../components/content/NoticeShare";
import AndroidDiscovery from "../components/content/AndroidDiscovery";
import SharePriceButton from "../components/content/SharePriceButton";
import { verifiedReference, referenceShare } from "../../../shared/priceShare";
import AdsterraNativeAd from "../components/ads/AdsterraNativeAd";
import AdsterraBannerAd from "../components/ads/AdsterraBannerAd";
import RentalReferral from "../components/ads/RentalReferral";
import RoadStatusLink from "../components/road/RoadStatusLink";
import { TravelLinks } from "../components/content/TravelLinks";
import { Link } from "react-router-dom";
import { SR_KOSOVO_PATH } from "../config/srKosovo";
import { SQ_ALBANIA_PATH } from "../config/localizedAlbania";
import type { Lang } from "../models/i18n";
import type { Currency } from "../models/currency";
import type { FuelType, LatestEurope, CountryPrices } from "../models/fuel";
import type { Trends } from "../models/trends";
import type { TDict } from "../locales";
import type { FxRates } from "../utils/currency";
import { COUNTRY_EDITORIAL, getCountryEditorial } from "../config/countryContent";
import { euCountryByName } from "../config/euCountries";
import { countryPath, homePath, rankingsPath } from "../config/localizedPaths";
import { fuelPages, SQ_STATIONS, SQ_TRIP } from "../config/growth";
import { countryPageContent } from "../config/countryPageContent";
import { editorialCopy } from "../config/editorialCopy";
import { getCountryAnalysis } from "../generated/countryAnalysis";
import { ANALYSIS_META } from "../generated/analysisMeta";
import { compareCountries } from "../models/countryComparison";
import { getTrendSeries } from "../models/trends";
import { fuelLabel, getEurPrice } from "../utils/fuel";
import { convertEur, getCurrencyForCountry, hasRate } from "../utils/currency";
import { formatMoney, litrePrice } from "../utils/money";
import CountryFlag from "../components/ui/CountryFlag";
import { countryLabel } from "../utils/countryLabel";
import { isUnverifiedMarket, marketSource } from "../models/marketDate";
import { europeRank, marketAverage, rankableMarkets } from "../models/marketRanking";
import TrendCard from "../components/fuel/TrendCard";
import OfficialRegulationCard from "../components/fuel/OfficialRegulationCard";
import RegionalBrief, { RegionalHistoryTable } from "../components/fuel/RegionalBrief";
import { noticeAnswer, regionalNoticeExpired, regionalScope, regionalLabel, regionalAmount, regionalDate, regionalNames, regionalFuelForSlot, regionalMarket, regionalNotices } from "../config/regionalNotices";
import { EditorialCallout, EditorialMetrics, EditorialSection, EditorialShell } from "../components/content/EditorialLayout";

type Props = {
  slug: string;
  t: TDict;
  lang: Lang;
  data: LatestEurope | null;
  trends: Trends | null;
  fuelType: FuelType;
  setFuelType: (v: FuelType) => void;
  loading: boolean;
  setCountry: (country: string) => void;
  currency: Currency;
  fxRates: FxRates | null;
};

const FUELS: FuelType[] = ["gasoline95", "diesel", "lpg"];

function thirtyDayDelta(trends: Trends | null, country: string, fuel: FuelType) {
  const series = getTrendSeries(trends, country, fuel);
  if (!series) return null;
  const values = series.map((value, index) => ({ value, index })).filter((point): point is { value: number; index: number } => typeof point.value === "number" && Number.isFinite(point.value));
  if (values.length < 2) return null;
  const latest = values[values.length - 1];
  const target = Date.parse(trends!.dates[latest.index]) - 30 * 86400000;
  const earlier = [...values].reverse().find(point => Date.parse(trends!.dates[point.index]) <= target);
  if (!earlier || target - Date.parse(trends!.dates[earlier.index]) > 7 * 86400000) return null;
  return { value: latest.value - earlier.value, since: trends!.dates[earlier.index] };
}

function signed(value: number, lang: Lang) {
  return `${value > 0 ? "+" : value < 0 ? "−" : ""}${litrePrice(Math.abs(value), lang)}`;
}

function eurPrice(row: CountryPrices | null, fuel: FuelType) {
  return getEurPrice(row, fuel);
}

export default function CountryFuelPricesPage({
  slug, t, lang, data, trends, fuelType, setFuelType, loading, setCountry, currency, fxRates,
}: Props) {
  const editorial = getCountryEditorial(slug);
  const copy = editorialCopy[lang];
  const c = copy.country;

  if (!editorial) {
    return (
      <EditorialShell variant="newsroom" eyebrow={c.eyebrow} title={c.notFoundTitle} lede={c.notFoundText} sections={[]} contentsLabel={copy.contents} actions={<Link className="editorialAction editorialActionPrimary" to={homePath(lang)}>{c.dashboardCta}</Link>}>
        <div />
      </EditorialShell>
    );
  }

  const countryName = editorial.dataCountryName;
  const displayName = countryLabel(editorial.label, lang);
  const safe = countryPageContent(editorial, data, lang);
  const row = data?.countries.find((item) => item.country === countryName) ?? null;
  const hasAnyPrice = !!row && FUELS.some((fuel) => typeof eurPrice(row, fuel) === "number");
  const shareValue = data ? verifiedReference(data, countryName, fuelType) : null;
  const selectedPrice = eurPrice(row, fuelType);
  const markets = rankableMarkets(data, fuelType);
  const average = marketAverage(markets);
  const rank = europeRank(markets, row, fuelType);
  const comparable = selectedPrice != null && !isUnverifiedMarket(row);
  const delta30 = selectedPrice != null && getTrendSeries(trends, countryName, fuelType)?.filter(v => v != null).at(-1) === selectedPrice ? thirtyDayDelta(trends, countryName, fuelType) : null;
  const localCurrency = getCurrencyForCountry(countryName);
  const localValue = hasRate(localCurrency, fxRates) ? convertEur(selectedPrice, localCurrency, fxRates) : null;
  const userValue = currency === "local" && localValue != null ? formatMoney(localValue, localCurrency, lang) : selectedPrice == null ? "—" : litrePrice(selectedPrice, lang);
  const updated = row?.provenance === "unavailable" ? (lang === "sq" ? "Pa referencë aktuale" : "No current reference") : row?.source_as_of ? formatDate(row.source_as_of, lang) : (row?.provenance ? (row.last_observed_at ? `${lang === "sq" ? "Vëzhguar" : "Observed"} ${formatDate(row.last_observed_at, lang)}` : (lang === "sq" ? "E paverifikuar" : "Unverified")) : data?.as_of ? formatDate(data.as_of, lang) : copy.unavailable);
  const source = marketSource(row, data, lang);
  const sourceStale = ANALYSIS_META.stale || !data?.as_of || row?.provenance === "date-unverified" || row?.provenance === "historical-fallback";
  const analysisHtml = getCountryAnalysis(slug, lang);
  const regional = regionalMarket(countryName);
  const notices = regional ? regionalNotices(regional) : [];
  const latestNotice = notices[0];
  const hasPriceContent = hasAnyPrice || (!!latestNotice && !regionalNoticeExpired(latestNotice));
  const noticeTitle = latestNotice && regionalLabel(latestNotice, lang);
  const noticeFuel = regionalFuelForSlot(latestNotice, fuelType);
  const noticeName = noticeFuel ? regionalNames[noticeFuel][lang === "sq" ? 1 : 0] : fuelLabel(t, fuelType);
  const noticeAmount = latestNotice && noticeFuel ? latestNotice.prices[noticeFuel] : undefined;
  const hasTrend = (getTrendSeries(trends, countryName, fuelType)?.filter(v => typeof v === "number" && Number.isFinite(v)).length ?? 0) >= 2;
  const neighborFigure = (name: string) => {
    const market = regionalMarket(name);
    if (market) {
      const notice = regionalNotices(market)[0];
      const key = regionalFuelForSlot(notice, fuelType);
      const amount = notice && key ? notice.prices[key] : undefined;
      return notice && amount && key ? `${regionalNames[key][lang === "sq" ? 1 : 0]} · ${regionalAmount(amount, notice.currency, lang)}/L · ${regionalDate(notice.date, lang)}` : null;
    }
    const value = eurPrice(data?.countries.find(item => item.country === name) ?? null, fuelType);
    return value == null ? null : `${litrePrice(value, lang)}/L · ${lang === "sq" ? "referencë BE" : "EU reference"}`;
  };
  const neighbours = countryName === "Albania" ? ["Kosovo", "Greece"] : euCountryByName(countryName)?.nearby ?? [];
  const tripPath = lang === "sq" ? SQ_TRIP : "/trip-cost-calculator";
  const decisionCopy = lang === "sq" ? {
    fillTitle: "Kostoja e një furnizimi prej 50 L",
    fillText: (fuel: string) => `Me çmimin orientues të datuar (${fuel.toLowerCase()}), 50 litra kushtojnë:`,
    neighborTitle: "Krahasimi i furnizimit me shtetet fqinje",
    cheaper: (country: string, amount: string) => `Në ${country}, 50 L kushtojnë ${amount} më pak.`,
    dearer: (country: string, amount: string) => `Në ${country}, 50 L kushtojnë ${amount} më shumë.`,
    level: (country: string) => `Në ${country}, 50 L kushtojnë pothuajse njësoj.`,
    unavailable: (country: string) => `Krahasimi nuk disponohet për këtë karburant (${country}).`,
    calculator: "Llogarit koston për rrugën tënde",
    related: "Planifiko me çmimet e Shqipërisë",
    relatedText: "Përdor vlerat orientuese të datuara për një distancë dhe konsum konkret, ose kontrollo çmimet e Shqipërisë para se të krahasosh kufirin.",
    albaniaPrices: "Shiko çmimet e Shqipërisë",
  } : {
    fillTitle: "What a 50 L fill-up costs",
    fillText: (fuel: string) => `At the dated ${fuel.toLowerCase()} reference price, 50 litres cost:`,
    neighborTitle: "Fill-up comparison with nearby countries",
    cheaper: (country: string, amount: string) => `${country} costs ${amount} less per 50 L.`,
    dearer: (country: string, amount: string) => `${country} costs ${amount} more per 50 L.`,
    level: (country: string) => `${country} matches ${displayName} at published precision per 50 L.`,
    unavailable: (country: string) => `The ${country} comparison is unavailable for this fuel.`,
    calculator: "Calculate your route cost",
    related: "Plan with dated Albania prices",
    relatedText: "Use dated reference values for a specific distance and consumption, or check Albania's prices before comparing a border crossing.",
    albaniaPrices: "View Albania fuel prices",
  };

  const sections = [
    { id: "country-prices", label: noticeTitle ?? c.currentPrices(displayName) },
    { id: "country-trend", label: c.trend(displayName) },
    ...(analysisHtml ? [{ id: "country-history", label: lang === "sq" ? "Leximi historik" : "Historical reading" }] : []),
    { id: "country-market", label: c.market(displayName) },
    { id: "country-comparison", label: countryName === "Albania" ? c.albaniaReference : c.comparison(displayName) },
    { id: "country-travel", label: c.travel },
    { id: "country-coverage", label: c.limitations },
    { id: "country-faq", label: c.faq(displayName) },
  ];

  const albaniaNotice = noticeAnswer("Albania", lang);

  return (
    <EditorialShell
      variant="newsroom"
      eyebrow={c.eyebrow}
      title={c.title(displayName)}
      lede={regional ? safe.openingAnswer : hasAnyPrice ? c.lede(displayName) : c.ledeNoPrice(displayName)}
      status={regional ? (latestNotice && regionalNoticeExpired(latestNotice) ? c.lastKnown : noticeTitle ?? copy.unavailable) : !hasAnyPrice ? c.noReference : sourceStale ? c.stale : c.fresh}
      updated={latestNotice ? c.dataUpdated(regionalDate(latestNotice.date, lang)) : hasAnyPrice ? c.dataUpdated(updated) : undefined}
      sections={sections}
      contentsLabel={copy.contents}
      heroAside={slug === "albania" || slug === "kosovo" ? <RegionalBrief market={slug === "albania" ? "AL" : "XK"} lang={lang} /> : !hasAnyPrice ? undefined :
        <div className="countryHeroInstrument">
          <CountryFlag country={countryName} className="countryHeroFlag" />
          <div><small>{c.priceNow} · {fuelLabel(t, fuelType)}</small><strong>{userValue}</strong><span>{selectedPrice == null ? copy.unavailable : c.perLitre}</span></div>
          <EditorialMetrics items={[
            { label: c.europeRank, value: rank == null ? "—" : `#${rank}/${markets.length}` },
            { label: c.versusAverage, value: !comparable || average == null ? "—" : signed(selectedPrice - average, lang) },
            { label: c.thirtyDay, value: delta30 == null ? "—" : signed(delta30.value, lang), note: delta30 == null ? undefined : `${lang === "sq" ? "nga" : "since"} ${formatDate(delta30.since, lang, { year: false })}` },
            ...(localCurrency === "EUR" ? [] : [{ label: c.localEstimate, value: localValue == null ? "—" : formatMoney(localValue, localCurrency, lang) }]),
          ]} />
        </div>
      }
      actions={<><Link className="editorialAction editorialActionPrimary" to={homePath(lang)} onClick={() => setCountry(countryName)}>{c.openDashboard(displayName)}</Link><Link className="editorialAction" to="/compare">{c.compareCta}</Link></>}
    >
      {slug === "albania" ? <p className="contentBody ksInline" lang="sq">Në shqip: <Link to={SQ_ALBANIA_PATH} hrefLang="sq">çmimet e karburanteve në Shqipëri</Link>{fuelPages.map(page => <span key={page.path}> · <Link to={page.path} hrefLang="sq">{page.title.replace(" në Shqipëri", "")}</Link></span>)}</p> : null}
      {slug === "kosovo" && <p className="contentBody ksInline" lang="sr-Latn">Na srpskom: <Link to={SR_KOSOVO_PATH} hrefLang="sr">cene goriva na Kosovu</Link></p>}
      {slug === "france" && <p className="contentBody"><Link to="/fr/prix-carburants" lang="fr">Prix des carburants par station en France →</Link></p>}
      {!regional && hasAnyPrice && sourceStale ? <p className="editorialStaleNotice" role="status">{lang === "sq" ? `Leximi burimor është i datës ${updated}; kontrollo çmimet në pompë para udhëtimit. ${holidayBulletinNote(lang)}` : `The source reading is dated ${updated}; check pump prices before travelling. ${holidayBulletinNote(lang)}`}</p> : null}

      <EditorialSection id="country-prices" index="01" title={noticeTitle ?? c.currentPrices(displayName)} intro={latestNotice ? regionalScope(latestNotice, lang) : c.currentIntro} tone="accent">
        {latestNotice && <NoticeShare row={latestNotice} lang={lang} />}
        <SharePriceButton lang={lang} text={shareValue ? referenceShare(shareValue, countryName, fuelLabel(t, fuelType), lang, countryPath(slug, lang)) : null} />
        {slug === "albania" && <AndroidDiscovery lang={lang} />}
        {loading ? <p role="status">{c.loading}</p> : null}
        {!loading && !hasAnyPrice && !latestNotice ? <EditorialCallout label={copy.unavailable} warning>{c.missing(displayName)}</EditorialCallout> : null}
        {!loading && hasAnyPrice ? (
          <div className="countryPriceGrid" role="group" aria-label={c.currentPrices(displayName)}>
            {FUELS.map((fuel) => {
              const value = eurPrice(row, fuel);
              return (
                <button key={fuel} type="button" className={`countryPriceTile ${fuelType === fuel ? "isSelected" : ""}`} aria-pressed={fuelType === fuel} onClick={() => setFuelType(fuel)} disabled={value == null}>
                  <span>{fuelLabel(t, fuel)}</span><strong>{value == null ? "—" : litrePrice(value, lang)}</strong><small>{c.eurReference}</small>
                </button>
              );
            })}
          </div>
        ) : null}
        {slug === "kosovo" ? <OfficialRegulationCard market="XK" lang={lang} /> : null}
      </EditorialSection>

      <AdsterraNativeAd location="country-after-current-prices" enabled={hasPriceContent && !loading} />
      <EditorialSection id="country-trend" index="02" title={c.trend(displayName)} intro={c.trendIntro(displayName)}>
        {hasTrend || !notices.length
          ? <div className="contentToolEmbed"><TrendCard t={t} lang={lang} trends={trends} country={countryName} fuelType={fuelType} setFuelType={setFuelType} />{hasTrend ? null : <p>{copy.unavailable}</p>}</div>
          : <><RegionalHistoryTable rows={notices.slice(0, 10)} lang={lang} /><p className="contentBody">{lang === "sq" ? "Njoftimet e datuara të çmimeve, më të rejat në krye. Çmimet në pompë mund të ndryshojnë." : "Dated price notices, newest first. Pump prices may differ."}</p></>}
      </EditorialSection>

      {analysisHtml ? <EditorialSection id="country-history" index="03" title={lang === "sq" ? "Çfarë tregon historiku" : "What the history says"}><div className="countryAnalysisHtml" dangerouslySetInnerHTML={{ __html: analysisHtml }} /></EditorialSection> : null}

      <EditorialSection id="country-market" index={analysisHtml ? "04" : "03"} title={c.market(displayName)}><p>{safe.marketOverview}</p></EditorialSection>

      <EditorialSection id="country-comparison" index={analysisHtml ? "05" : "04"} title={countryName === "Albania" ? c.albaniaReference : c.comparison(displayName)}>
        {neighbours.length ? (
          <div className="countryDecisionGrid">
            <div className="editorialCard countryFillCard">
              <b>{decisionCopy.fillTitle}</b>
              <p>{selectedPrice == null && noticeAmount && latestNotice
                ? (lang === "sq" ? `Me çmimin e ${regionalDate(latestNotice.date, lang)} (${noticeName.toLowerCase()}), 50 litra kushtojnë:` : `At the ${regionalDate(latestNotice.date, lang)} price for ${noticeName.toLowerCase()}, 50 litres cost:`)
                : decisionCopy.fillText(fuelLabel(t, fuelType))}</p>
              <strong className="countryDecisionValue">{selectedPrice != null ? formatMoney(selectedPrice * 50, "EUR", lang) : noticeAmount && latestNotice ? regionalAmount(noticeAmount, latestNotice.currency, lang, 50) : copy.unavailable}</strong>
              {localValue == null || localCurrency === "EUR" ? null : <small>{formatMoney(localValue * 50, localCurrency, lang)}</small>}
              <Link className="editorialAction editorialActionPrimary" to={tripPath}>{decisionCopy.calculator}</Link>
            </div>
            <div className="editorialCard countryNeighborCard">
              <b>{decisionCopy.neighborTitle}</b>
              <div className="countryNeighborLinks">
                {neighbours.map((neighbor) => {
                  const neighborName = countryLabel(neighbor, lang);
                  const difference = compareCountries(data, neighbor, countryName, fuelType)?.differenceForTank ?? null;
                  const figure = difference == null ? neighborFigure(neighbor) : null;
                  const comparison = difference == null
                    ? figure ?? decisionCopy.unavailable(neighborName)
                    : Math.abs(difference) < 0.05
                      ? decisionCopy.level(neighborName)
                      : difference < 0
                        ? decisionCopy.cheaper(neighborName, formatMoney(Math.abs(difference), "EUR", lang))
                        : decisionCopy.dearer(neighborName, formatMoney(difference, "EUR", lang));
                  const slugFor = COUNTRY_EDITORIAL.find((item) => item.dataCountryName === neighbor)?.slug;
                  return slugFor
                    ? <Link key={neighbor} to={countryPath(slugFor, lang)}><span>{neighborName}</span><small>{comparison}</small></Link>
                    : <span key={neighbor}><span>{neighborName}</span><small>{comparison}</small></span>;
                })}
              </div>
            </div>
          </div>
        ) : (
          <><p>{hasAnyPrice ? c.albaniaOutside : c.noReferenceText}</p>{albaniaNotice ? <p>{countryLabel("Albania", lang)}: {albaniaNotice}</p> : null}</>
        )}
        <p>{safe.albaniaContext}</p>
        {countryName === "Albania" ? null : <EditorialCallout label={decisionCopy.related}><p>{decisionCopy.relatedText}</p><div className="editorialHeroActions"><Link className="editorialAction editorialActionPrimary" to={countryPath("albania", lang)}>{decisionCopy.albaniaPrices}</Link><Link className="editorialAction" to={tripPath}>{decisionCopy.calculator}</Link></div></EditorialCallout>}
      </EditorialSection>

      <EditorialSection id="country-travel" index={analysisHtml ? "06" : "05"} title={c.travel}>
        <div className="editorialCardGrid"><div className="editorialCard"><b>{c.travel}</b><p>{safe.travelRelevance}</p></div><div className="editorialCard"><b>{c.borders}</b><p>{safe.borderAdvice}</p></div><div className="editorialCard"><b>{c.fuels(displayName)}</b><p>{safe.fuelInterpretation}</p></div></div>
      </EditorialSection>

      {countryName === "Albania" ? <><TravelLinks lang={lang} /><RoadStatusLink lang={lang} /><RentalReferral lang={lang} placement="albania" /></> : null}
      <EditorialSection id="country-coverage" index={analysisHtml ? "07" : "06"} title={c.limitations}>
        <p>{safe.dataLimitations}</p><p>{safe.sourceTransparency}</p>
        {source.name ? <EditorialCallout label={copy.source}>{source.url ? <a href={source.url} target="_blank" rel="noopener noreferrer">{source.name}</a> : source.name}{row?.provenance === "unavailable" ? null : <> · {c.dataUpdated(updated)}</>}</EditorialCallout> : null}
      </EditorialSection>

      <AdsterraBannerAd location="country-after-coverage" enabled={hasPriceContent && !loading} />

      <EditorialSection id="country-faq" index={analysisHtml ? "08" : "07"} title={c.faq(displayName)}>
        {safe.faqs.map((faq) => <details className="editorialFaq" key={faq.question}><summary>{faq.question}</summary><p>{faq.answer}</p></details>)}
      </EditorialSection>

      <EditorialSection id="country-explore" title={c.explore} tone="accent">
        <p className="contentBody"><Link to="/fuel-detour-calculator">{lang === "sq" ? "Krahaso devijimin për furnizim" : "Compare a refuelling detour"}</Link>{" \u00b7 "}<Link to={lang === "sq" ? SQ_STATIONS : "/stations"}>{lang === "sq" ? "Gjej stacione" : "Find listed stations"}</Link></p>
        <div className="editorialHeroActions"><Link className="editorialAction editorialActionPrimary" to={homePath(lang)} onClick={() => setCountry(countryName)}>{c.dashboardCta}</Link><Link className="editorialAction" to={rankingsPath(lang)}>{c.rankingsCta}</Link><Link className="editorialAction" to="/compare">{c.compareCta}</Link></div>
      </EditorialSection>
    </EditorialShell>
  );
}
