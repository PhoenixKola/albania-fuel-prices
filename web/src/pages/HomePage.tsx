import { lazy, Suspense, useCallback, useMemo, useState, type MouseEvent } from "react";
import { Link } from "react-router-dom";
import { rankingsPath, roadPath } from "../config/localizedPaths";
import type { Lang } from "../models/i18n";
import type { Currency } from "../models/currency";
import type { CountryPrices, FuelType, LatestEurope } from "../models/fuel";
import type { TDict } from "../locales";
import type { FxRates } from "../utils/currency";
import type { Trends } from "../models/trends";
import { getWeeklyDeltaEur } from "../models/trends";
import { getEurPrice } from "../utils/fuel";
import PumpPriceField from "../components/content/PumpPriceField";
import { formatDate } from "../utils/localeFormat";
import { resolveRegionalPrice } from "../config/regionalNotices";
import { isEuropeanCountry } from "../utils/regions";
import { isUnverifiedMarket } from "../models/marketDate";
import { europeRank, marketAverage, rankableMarkets } from "../models/marketRanking";
import { DEFAULT_ALL_PER_EUR, STORAGE_ALL_RATE_KEY } from "../config/constants";
import { useLocalStorageState } from "../hooks/useLocalStorageState";

import AdsterraNativeAd from "../components/ads/AdsterraNativeAd";
import AlbanianFuelLinks from "../components/content/AlbanianFuelLinks";
import { TravelLinks } from "../components/content/TravelLinks";
import FuelPulse from "../components/fuel/FuelPulse";
import QuickCalcCard from "../components/fuel/QuickCalcCard";
import SourceCard from "../components/meta/SourceCard";
import Notice from "../components/feedback/Notice";
import ToastHost from "../components/feedback/ToastHost";

import { HOME_SUMMARY_HTML } from "../generated/homeSummary";
import HeroIntro, { type HomeFreshness, type HomeHeroModel } from "../components/content/HeroIntro";
import EditorialSummary from "../components/content/EditorialSummary";
import MethodologySection from "../components/content/MethodologySection";
import JourneyShowcase from "../components/home/livingRoad/JourneyShowcase";
import { journeyProgress } from "../components/home/livingRoad/roadPath";
import { estimateJourney } from "../components/home/livingRoad/journey";
import { prefersReducedMotion } from "../components/home/livingRoad/roadMotion";
import "../styles/home.css";
import "../styles/home-signature.css";
import "../components/home/livingRoad/livingRoad.css";

const HomeEditorialDeepDive = lazy(() => import("../components/content/HomeEditorialDeepDive"));
const HOME_RENDERED_AT = Date.now();

type Props = {
  t: TDict;
  lang: Lang;
  data: LatestEurope | null;
  error: string;
  loading: boolean;
  countries: string[];
  country: string;
  selected: CountryPrices | null;
  fuelType: FuelType;
  setFuelType: (v: FuelType) => void;
  setCountry: (c: string) => void;
  currency: Currency;
  setCurrency: (c: Currency) => void;
  fxRates: FxRates | null;
  trends: Trends | null;
  toast: string | null;
  show: (msg: string) => void;
  refresh: () => void;
};

type DecisionLink = {
  to: string;
  eyebrow: string;
  title: string;
  text: string;
  cta: string;
  icon: "compare" | "rankings" | "roads" | "stations";
};

function RouteIcon({ icon }: { icon: DecisionLink["icon"] }) {
  if (icon === "compare") {
    return <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 8h18M7 8l4-4M7 8l4 4M25 24H7m18 0-4-4m4 4-4 4" /></svg>;
  }
  if (icon === "rankings") {
    return <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 26V16h6v10M13 26V9h6v17M20 26V4h6v22M4 26h24" /></svg>;
  }
  if (icon === "roads") {
    return <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M12 28 15 4M20 28 17 4M16 9v4M16 18v5M5 26c4-3 6-3 9-1M27 7c-4 3-6 3-9 1" /></svg>;
  }
  return <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 28V6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v22M8 14h14M12 9h6M22 9h3l3 4v10a3 3 0 0 1-6 0v-5" /></svg>;
}

function DriverDecisionRail({ t, lang }: { t: TDict; lang: Lang }) {
  const road = lang === "sq"
    ? { title: "Kontrollo rrugën", text: "Shiko kufizimet, mbylljet dhe datën e fundit të verifikimit.", cta: "Gjendja e rrugëve" }
    : { title: "Check the road", text: "Review restrictions, closures, and the latest verification date.", cta: "Road conditions" };
  const links: DecisionLink[] = [
    { to: "/compare", eyebrow: "01", title: t.homeRouteCompareTitle, text: t.homeRouteCompareText, cta: t.homeRouteCta, icon: "compare" },
    { to: rankingsPath(lang), eyebrow: "02", title: t.homeRouteRankingsTitle, text: t.homeRouteRankingsText, cta: t.homeRouteCta, icon: "rankings" },
    { to: roadPath(lang), eyebrow: "03", title: road.title, text: road.text, cta: road.cta, icon: "roads" },
    { to: "/stations", eyebrow: "04", title: t.homeRouteStationsTitle, text: t.homeRouteStationsText, cta: t.homeRouteCta, icon: "stations" },
  ];

  return (
    <section className="homeDecisionRoute" aria-labelledby="home-routes-title">
      <SectionIntro kicker={t.homeRoutesKicker} title={t.homeRoutesTitle} text={t.homeRoutesSubtitle} id="home-routes-title" />
      <nav className="homeDecisionTrack" aria-label={t.homeRoutesTitle}>
        {links.map((item) => (
          <Link className={`homeDecisionStop homeDecisionStop-${item.icon}`} to={item.to} key={item.to}>
            <span className="homeDecisionMarker"><i>{item.eyebrow}</i><RouteIcon icon={item.icon} /></span>
            <span className="homeDecisionCopy"><strong>{item.title}</strong><small>{item.text}</small></span>
            <span className="homeDecisionAction">{item.cta}<i aria-hidden="true">→</i></span>
          </Link>
        ))}
      </nav>
    </section>
  );
}

function SectionIntro({ kicker, title, text, id }: { kicker: string; title: string; text: string; id?: string }) {
  return (
    <div className="homeSectionIntro">
      <span className="homeEyebrow">{kicker}</span>
      <h2 id={id}>{title}</h2>
      <p>{text}</p>
    </div>
  );
}

export default function HomePage({
  t,
  lang,
  data,
  error,
  loading,
  countries,
  country,
  selected,
  fuelType,
  setFuelType,
  setCountry,
  currency,
  setCurrency,
  fxRates,
  trends,
  toast,
  show,
  refresh,
}: Props) {
  const [allPerEurStored, setAllPerEur] = useLocalStorageState<number>(STORAGE_ALL_RATE_KEY, 0, {
    deserialize: (raw) => {
      const n = Number(raw);
      return Number.isFinite(n) && n > 0 ? n : 0;
    },
    serialize: (v) => String(v),
  });

  const allPerEur = useMemo(() => {
    if (allPerEurStored > 0) return allPerEurStored;
    const live = fxRates?.["ALL"];
    return typeof live === "number" && live > 0 ? Math.round(live * 10) / 10 : DEFAULT_ALL_PER_EUR;
  }, [allPerEurStored, fxRates]);

  // A price typed by the visitor applies only to the market and fuel it was typed for.
  const priceKey = `${country}|${fuelType}`;
  const [typedPrice, setTypedPrice] = useState<{ key: string; eur: number } | null>(null);
  const ownPrice = typedPrice?.key === priceKey ? typedPrice.eur : null;
  const setOwnPrice = useCallback((eur: number | null) => setTypedPrice(eur === null ? null : { key: priceKey, eur }), [priceKey]);
  const regionalPrice = useMemo(() => resolveRegionalPrice(country, fuelType, allPerEur), [country, fuelType, allPerEur]);
  const referencePrice = getEurPrice(selected, fuelType);

  // One trip shared by the journey showcase and the quick calculator's trip tab.
  const [tripKm, setTripKm] = useState(50);
  const [tripConsumption, setTripConsumption] = useState(7);
  const [carEngaged, setCarEngaged] = useState(false);
  const changeTripKm = useCallback((value: number) => { setTripKm(value); setCarEngaged(true); }, []);
  const changeTripConsumption = useCallback((value: number) => { setTripConsumption(value); setCarEngaged(true); }, []);
  const tripValid = estimateJourney(tripKm, tripConsumption, 1).status !== "invalid";
  const heroCarProgress = carEngaged && tripValid ? journeyProgress(tripKm) : 0;

  const startJourney = useCallback((event: MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById("journey");
    if (!target) return;
    event.preventDefault();
    setCarEngaged(true);
    const reduced = prefersReducedMotion();
    // Let the departure read for a moment before the page follows the road down.
    window.setTimeout(() => {
      target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      target.focus({ preventScroll: true });
    }, reduced ? 0 : 480);
  }, []);

  const heroModel = useMemo<HomeHeroModel>(() => {
    const selectedPrice = regionalPrice && !regionalPrice.lastKnown ? regionalPrice.eur : getEurPrice(selected, fuelType);
    const markets = rankableMarkets(data, fuelType);
    const europeanAverage = marketAverage(markets);
    const rank = europeRank(markets, selected, fuelType);
    const comparable = selectedPrice != null && !isUnverifiedMarket(selected);

    return {
      selectedPrice,
      country,
      fuelType,
      rank,
      marketTotal: markets.length,
      europeanAverage,
      averageDifference: comparable && europeanAverage != null ? selectedPrice - europeanAverage : null,
      weeklyDelta: getWeeklyDeltaEur(trends, country, fuelType),
      updatedAt: data?.fetched_at_utc ?? null,
    };
  }, [regionalPrice, country, data, fuelType, selected, trends]);

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      show(t.copied);
    } catch {
      show(t.homeCopyFailed);
    }
  };

  const shareText = async (text: string) => {
    const nav = navigator as Navigator & { share?: (shareData: ShareData) => Promise<void> };
    if (nav.share) {
      try {
        await nav.share({ title: t.shareTextTitle, text });
      } catch {
        // The native share sheet can be dismissed without being an error state.
      }
      return;
    }
    await copyText(text);
  };

  const canShowAds = !loading && !error && !!data && data.countries.length > 0;
  const editorialItems = data?.countries
    ?.filter((item) => isEuropeanCountry(item.country) && !isUnverifiedMarket(item))
    .map((item) => ({
      country: item.country,
      petrol: typeof item.gasoline95_eur === "number" ? item.gasoline95_eur : null,
      diesel: typeof item.diesel_eur === "number" ? item.diesel_eur : null,
      currency: "EUR",
    })) ?? [];

  const freshness = useMemo<HomeFreshness>(() => {
    if (!data?.as_of) return {
      state: "unknown",
      shortLabel: lang === "sq" ? "Data e panjohur" : "Date unavailable",
      detail: t.heroLiveFallback,
    };
    const asOf = new Date(`${data.as_of}T00:00:00Z`);
    if (Number.isNaN(asOf.getTime())) return {
      state: "unknown",
      shortLabel: lang === "sq" ? "Data e panjohur" : "Date unavailable",
      detail: t.heroLiveFallback,
    };
    const days = Math.max(0, Math.floor((HOME_RENDERED_AT - asOf.getTime()) / 86_400_000));
    const date = formatDate(asOf, lang);
    if (days <= 3) return {
      state: "current",
      shortLabel: date,
      detail: lang === "sq" ? `Vlerat e referencës më ${date}.` : `Reference values dated ${date}.`,
    };
    return {
      state: "stale",
      shortLabel: lang === "sq" ? `${days} ditë të vjetra` : `${days} days old`,
      detail: t.homeStaleNotice(date, days),
    };
  }, [data, lang, t]);

  return (
    <main className="homeExperience">
      <ToastHost message={toast} />
      {/* One continuous road: no section gap between the station and the drive. */}
      <div className="lrRoadSequence">
        <HeroIntro
          t={t}
          lang={lang}
          model={heroModel}
          data={data}
          selected={selected}
          countries={countries}
          currency={currency}
          fxRates={fxRates}
          freshness={freshness}
          loading={loading}
          onSelectCountry={setCountry}
          onSelectFuel={setFuelType}
          carProgress={heroCarProgress}
          onEstimate={startJourney}
        />

        {error ? <Notice t={t} message={error} onRetry={refresh} /> : null}

        <JourneyShowcase
          t={t}
          lang={lang}
          data={data}
          country={country}
          selected={selected}
          fuelType={fuelType}
          setFuelType={setFuelType}
          currency={currency}
          fxRates={fxRates}
          allPerEur={allPerEur}
          ownPrice={ownPrice}
          onOwnPriceChange={setOwnPrice}
          km={tripKm}
          consumption={tripConsumption}
          onKmChange={changeTripKm}
          onConsumptionChange={changeTripConsumption}
        />
      </div>

      <FuelPulse
        t={t}
        lang={lang}
        data={data}
        loading={loading}
        countries={countries}
        country={country}
        selected={selected}
        fuelType={fuelType}
        setFuelType={setFuelType}
        setCountry={setCountry}
        currency={currency}
        fxRates={fxRates}
        trends={trends}
        model={heroModel}
        onCopy={copyText}
        onShare={shareText}
      />

      <AdsterraNativeAd location="home-after-primary-prices" enabled={canShowAds} />
      <section className="homeDashboardSection" aria-labelledby="home-albania-title">
        <SectionIntro
          kicker={lang === "sq" ? "Shqipëri" : "Albania"}
          title={lang === "sq" ? "Sa është nafta, benzina dhe gazi" : "Albania prices by fuel"}
          text={lang === "sq" ? "Çmimi i fundit i raportuar për çdo karburant, me datë dhe burim." : "The last reported price for each fuel, with its date and source. These pages are in Albanian."}
          id="home-albania-title"
        />
        <AlbanianFuelLinks />
      </section>
      <TravelLinks lang={lang} featured />
      <DriverDecisionRail t={t} lang={lang} />

      <section className="homeDashboardSection homeCalculatorSection" aria-labelledby="home-calculator-title">
        <SectionIntro kicker={t.homeCalculatorKicker} title={t.homeCalculatorTitle} text={t.homeCalculatorSubtitle} id="home-calculator-title" />
        <div className="homeCalculatorShell">
          <QuickCalcCard
            t={t}
            lang={lang}
            fuelType={fuelType}
            setFuelType={setFuelType}
            currency={currency}
            setCurrency={setCurrency}
            allPerEur={allPerEur}
            setAllPerEur={setAllPerEur}
            priceEur={ownPrice ?? regionalPrice?.eur ?? referencePrice}
            priceField={<PumpPriceField key={priceKey} lang={lang} country={country} allPerEur={allPerEur} own={ownPrice} regional={regionalPrice}
              referenceEur={referencePrice} referenceDate={data?.as_of} onChange={setOwnPrice} />}
            tripKm={tripKm}
            tripConsumption={tripConsumption}
            onTripKmChange={changeTripKm}
            onTripConsumptionChange={changeTripConsumption}
          />
        </div>
      </section>

      <section className="homeDashboardSection homeStorySection" aria-labelledby="home-story-title">
        <SectionIntro kicker={t.homeStoryKicker} title={t.homeStoryTitle} text={t.homeStorySubtitle} id="home-story-title" />
        <div className="homeStoryGrid">
          {HOME_SUMMARY_HTML[lang] ? <div className="homeMarketStory" dangerouslySetInnerHTML={{ __html: HOME_SUMMARY_HTML[lang] }} /> : null}
          <div className="homeEditorialPanel"><EditorialSummary t={t} lang={lang} items={editorialItems} title={lang === "sq" ? "Krahasimi i çmimeve në BE" : "EU price comparison"} compact /></div>
        </div>
      </section>

      <section className="homeDashboardSection homeTransparencySection" aria-labelledby="home-transparency-title">
        <SectionIntro kicker={t.homeTransparencyKicker} title={t.homeTransparencyTitle} text={t.homeTransparencySubtitle} id="home-transparency-title" />
        <div className="homeTransparencyLedger">
          <div className="homeSourcePanel"><SourceCard t={t} lang={lang} data={data} /></div>
          <div className="homeTrustDetails">
            <details className="contentAccordion homeDisclosure">
              <summary className="contentAccordionSummary">{t.accordionMethodology}</summary>
              <div className="contentAccordionBody">
                <MethodologySection
                  t={t}
                  fuelSourceLabel={data?.source ?? t.methodologyFuelSourceDefault}
                  fxSourceLabel={t.methodologyFxSourceDefault}
                  updateFrequency={t.methodologyUpdateFrequencyDefault}
                />
              </div>
            </details>

            <details className="contentAccordion homeDisclosure homeGuideDisclosure">
              <summary className="contentAccordionSummary">{t.accordionGuide}</summary>
              <div className="contentAccordionBody">
                <Suspense fallback={<section className="contentSection"><div className="skeletonWrap"><div className="skeletonLine" /><div className="skeletonLine short" /></div></section>}>
                  <HomeEditorialDeepDive data={data} lang={lang} />
                </Suspense>
              </div>
            </details>
          </div>
        </div>
      </section>


    </main>
  );
}
