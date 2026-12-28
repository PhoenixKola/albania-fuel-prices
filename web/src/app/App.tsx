import { growthPages, PLANNER, SQ_PLANNER, SQ_TRIP, SQ_STATIONS, isGrowthPage } from "../config/growth";
import PriceWatch from "../components/content/PriceWatch";
import { countAction, linkAction } from "../services/events";
import { ALBANIAN_ENABLED } from "../config/features";
import { useEffect, useCallback, useMemo, lazy, Suspense } from "react";
import { Routes, Route, useLocation, useParams, useNavigate } from "react-router-dom";
import { EU_REFERENCE_PATH, WEB_REFERENCE, WEB_TRENDS, resolveFetchedReference } from "../config/webReference";
import { formatDate } from "../utils/localeFormat";
import { SQ_ALBANIA_PATH, EN_ALBANIA_PATH } from "../config/localizedAlbania";
import { isPairedEnglishPath, pageLocale, pairedPath } from "../config/localizedPaths";
import { SQ_EUROPE_PATH, SQ_HOME_PATH, SQ_ROADS_PATH } from "../config/sqPaths";
import { EU_COUNTRIES, sqCountryPath } from "../config/euCountries";
import { useHydrated } from "../utils/hydration";
import "../styles/sq-fuel.css";
import { normalizeCanonicalPath } from "../utils/canonical";
import { SR_KOSOVO_PATH } from "../config/srKosovo";
import { FRANCE_TOOL_PATH } from "../config/franceTool";
import type { Lang } from "../models/i18n";
import type { FuelType } from "../models/fuel";
import type { LatestEurope } from "../models/fuel";
import type { Trends } from "../models/trends";
import type { Currency } from "../models/currency";
import { i18n } from "../locales";
import type { TDict } from "../locales";
import {
  DEFAULT_ALL_PER_EUR,
  STORAGE_LANG_KEY,
  STORAGE_COUNTRY_KEY,
  STORAGE_CURRENCY_KEY,
  STORAGE_FUELTYPE_KEY,
  STORAGE_STATIONS_RADIUS_KEY,
} from "../config/constants";
import { useLocalStorageState } from "../hooks/useLocalStorageState";
import { useTheme } from "../hooks/useTheme";
import { useFuelData } from "../hooks/useFuelData";
import { useFxRates } from "../hooks/useFxRates";
import { useWatchlist } from "../hooks/useWatchlist";
import { useToast } from "../hooks/useToast";

import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";

import HomePage from "../pages/HomePage";
const AlbanianGuide = lazy(() => import("../pages/AlbanianGuide"));
const FuelPlanner = lazy(() => import("../pages/FuelPlanner"));
const AlbaniaSqPage = lazy(() => import("../pages/AlbaniaSqPage"));
const StationsPage = lazy(() => import("../pages/StationsPage"));
const ComparePage = lazy(() => import("../pages/ComparePage"));
const RankingsPage = lazy(() => import("../pages/RankingsPage"));
const AboutPage = lazy(() => import("../pages/AboutPage"));
const ContactPage = lazy(() => import("../pages/ContactPage"));
const PrivacyPage = lazy(() => import("../pages/PrivacyPage"));
const TermsPage = lazy(() => import("../pages/TermsPage"));
const EditorialPolicyPage = lazy(() => import("../pages/EditorialPolicyPage"));
const DisclaimerPage = lazy(() => import("../pages/DisclaimerPage"));
const FuelQuizPage = lazy(() => import("../pages/FuelQuizPage"));
const DailyChallengePage = lazy(() => import("../pages/DailyChallengePage"));
const MethodologyPage = lazy(() => import("../pages/MethodologyPage"));
const HowFuelPricesWorkPage = lazy(() => import("../pages/HowFuelPricesWorkPage"));
const EuropeFuelComparisonPage = lazy(() => import("../pages/EuropeFuelComparisonPage"));
const RoadTripFuelGuidePage = lazy(() => import("../pages/RoadTripFuelGuidePage"));
const CountryFuelPricesPage = lazy(() => import("../pages/CountryFuelPricesPage"));
const MarketReportPage = lazy(() => import("../pages/MarketReportPage"));
const InsightsIndexPage = lazy(() => import("../pages/InsightsIndexPage"));
const InsightArticlePage = lazy(() => import("../pages/InsightArticlePage"));
const NotFoundPage = lazy(() => import("../pages/NotFoundPage"));
import RouteSeo from "./RouteSeo";
import { MonetizationProvider } from "../components/ads/MonetizationProvider";
const TripCostCalculatorPage = lazy(() => import("../pages/TripCostCalculatorPage"));
const FuelDetourCalculatorPage = lazy(() => import("../pages/FuelDetourCalculatorPage"));
const AlbaniaCarRentalGuidePage = lazy(() => import("../pages/AlbaniaCarRentalGuidePage"));
const RoadStatusPage = lazy(() => import("../pages/RoadStatusPage"));
const KosovoSrPage = lazy(() => import("../pages/KosovoSrPage"));
const FranceStationsPage = lazy(() => import("../pages/FranceStationsPage"));
import "../styles/travel.css";
import "../styles/fuel-detour.css";
import "../styles/editorial.css";


type CountryFuelRouteProps = {
  slug?: string;
  t: TDict;
  lang: Lang;
  data: LatestEurope | null;
  trends: Trends | null;
  fuelType: FuelType;
  setFuelType: (v: FuelType) => void;
  loading: boolean;
  setCountry: (country: string) => void;
  currency: Currency;
  fxRates: ReturnType<typeof useFxRates>["rates"];
};

function CountryFuelRoute({ slug, t, lang, data, trends, fuelType, setFuelType, loading, setCountry, currency, fxRates }: CountryFuelRouteProps) {
  const { countrySlug } = useParams<{ countrySlug: string }>();

  return (
    <CountryFuelPricesPage
      slug={slug ?? countrySlug ?? ""}
      t={t}
      lang={lang}
      data={data}
      trends={trends}
      fuelType={fuelType}
      setFuelType={setFuelType}
      loading={loading}
      setCountry={setCountry}
      currency={currency}
      fxRates={fxRates}
    />
  );
}

function RoadStatusRoute({ lang }: { lang: Lang }) {
  const { routeSlug } = useParams<{ routeSlug: string }>();
  return <RoadStatusPage key={routeSlug ?? "road-status-index"} lang={lang} initialSlug={routeSlug} />;
}

export default function App() {
  const { pathname, hash, search } = useLocation();
  const navigate = useNavigate();
  const localePath = normalizeCanonicalPath(pathname);
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    if (hash) {
      const frame = window.requestAnimationFrame(() => {
        const target = document.getElementById(decodeURIComponent(hash.slice(1)));
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        target?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
      });
      return () => window.cancelAnimationFrame(frame);
    }
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [pathname, hash]);

  const [preferredLang, setLang] = useLocalStorageState<Lang>(STORAGE_LANG_KEY, "en", {
    deserialize: (raw) => (raw === "sq" ? "sq" : "en"),
  });

  const lang: Lang = localePath === SQ_HOME_PATH || localePath.startsWith("/sq/") ? "sq"
    : localePath === EN_ALBANIA_PATH || isPairedEnglishPath(localePath) ? "en"
    : ALBANIAN_ENABLED ? preferredLang : "en";

  // English URLs stay English for search; visitors who chose Albanian move to the Albanian counterpart.
  const hydrated = useHydrated();
  useEffect(() => {
    const counterpart = pairedPath(localePath);
    if (hydrated && ALBANIAN_ENABLED && preferredLang === "sq" && counterpart && isPairedEnglishPath(localePath)) navigate(counterpart + search + hash, { replace: true });
  }, [hydrated, localePath, preferredLang, navigate, search, hash]);

  useEffect(() => {
    document.addEventListener("click", linkAction);
    return () => document.removeEventListener("click", linkAction);
  }, []);

  useEffect(() => {
    document.documentElement.lang = pageLocale(localePath) ?? lang;
  }, [lang, localePath]);

  const t = i18n[lang];

  const toggleLang = () => {
    setLang(lang === "en" ? "sq" : "en");
    const counterpart = pairedPath(localePath);
    countAction(lang === "en" ? "albanian" : "english");
    if (counterpart) navigate(counterpart + search + hash);
    else if (isGrowthPage(localePath)) navigate(EN_ALBANIA_PATH);
  };

  // ── Shared state lifted from HomePage ──
  const [country, setCountry] = useLocalStorageState<string>(STORAGE_COUNTRY_KEY, "Albania");

  const [fuelType, setFuelType] = useLocalStorageState<FuelType>(STORAGE_FUELTYPE_KEY, "diesel", {
    deserialize: (raw) => (raw === "gasoline95" || raw === "lpg" || raw === "diesel" ? raw : "diesel"),
  });

  const [currency, setCurrency] = useLocalStorageState<Currency>(STORAGE_CURRENCY_KEY, "eur", {
    deserialize: (raw) => (raw === "local" ? "local" : "eur"),
  });

  const [radiusM, setRadiusM] = useLocalStorageState<number>(STORAGE_STATIONS_RADIUS_KEY, 5000, {
    deserialize: (raw) => {
      const n = Number(raw);
      return n === 2000 || n === 5000 || n === 10000 ? n : 5000;
    },
    serialize: (v) => String(v),
  });

  const { data, error, loading, refreshing, countries, selected, refresh } = useFuelData({
    initial: WEB_REFERENCE,
    url: EU_REFERENCE_PATH,
    resolve: resolveFetchedReference,
    country,
    setCountry,
  });

  const fx = useFxRates();
  const trends = WEB_TRENDS;
  const { watchlist, add, remove, has } = useWatchlist();
  const { toast, show } = useToast();

  const subtitle = useMemo(() => {
    if (!data) return t.subtitleLoading;
    return t.subtitleAsOf(formatDate(data.as_of, lang));
  }, [data, t, lang]);

  const handleRefresh = useCallback(() => {
    refresh();
  }, [refresh]);

  const homeElement = (
    <HomePage
      t={t}
      lang={lang}
      data={data}
      error={error}
      loading={loading}
      countries={countries}
      country={country}
      selected={selected}
      fuelType={fuelType}
      setFuelType={setFuelType}
      setCountry={setCountry}
      currency={currency}
      setCurrency={setCurrency}
      fxRates={fx.rates}
      trends={trends}
      toast={toast}
      show={show}
      refresh={refresh}
    />
  );
  const rankingsElement = (
    <RankingsPage
      t={t}
      lang={lang}
      data={data}
      fuelType={fuelType}
      setFuelType={setFuelType}
      currency={currency}
      fxRates={fx.rates}
      trends={trends}
      country={country}
      onOpen={setCountry}
    />
  );
  const countryElement = (slug?: string) => (
    <CountryFuelRoute
      slug={slug}
      t={t}
      lang={lang}
      data={data}
      trends={trends}
      fuelType={fuelType}
      setFuelType={setFuelType}
      loading={loading}
      setCountry={setCountry}
      currency={currency}
      fxRates={fx.rates}
    />
  );

  return (
    <MonetizationProvider lang={lang} locale={pageLocale(localePath)}><div className="page">
      <div className="container">
        <Navbar
          t={t}
          subtitle={subtitle}
          lang={lang}
          theme={theme}
          currency={currency}
          onSetCurrency={setCurrency}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          onToggleLang={toggleLang}
          onToggleTheme={toggleTheme}
        />

        <RouteSeo data={data} />
        <PriceWatch lang={lang} />

        <Suspense
          fallback={
            <section className="contentSection pageSkeleton" aria-busy="true">
              <div className="skeletonBlock skeletonBlockTitle" />
              <div className="skeletonBlock" />
              <div className="skeletonBlock skeletonBlockShort" />
            </section>
          }
        >
        <Routes>
          {growthPages.map(({ path }) => <Route key={path} path={path} element={
            path === SQ_TRIP ? <TripCostCalculatorPage lang={lang} data={data} fxRates={fx.rates} loading={loading} />
            : path === SQ_STATIONS ? <StationsPage t={t} lang={lang} radiusM={radiusM} setRadiusM={setRadiusM} />
            : path === PLANNER || path === SQ_PLANNER ? <FuelPlanner lang={lang} />
            : <AlbanianGuide path={path} />
          } />)}
          <Route path={SQ_ALBANIA_PATH} element={<AlbaniaSqPage data={data} fx={fx.rates?.ALL && fx.date ? { rate: fx.rates.ALL, date: fx.date } : null} />} />
          <Route path="/" element={homeElement} />
          <Route path={SQ_HOME_PATH} element={homeElement} />
          <Route
            path="/stations"
            element={<StationsPage t={t} lang={lang} radiusM={radiusM} setRadiusM={setRadiusM} />}
          />
          <Route
            path="/compare"
            element={
              <ComparePage
                t={t}
                lang={lang}
                data={data}
                watchlist={watchlist}
                has={has}
                current={country}
                onAdd={(c) => {
                  add(c);
                  show(`${t.addToWatchlist}: ${c}`);
                }}
                onRemove={(c) => {
                  remove(c);
                  show(`${t.remove}: ${c}`);
                }}
                onOpen={setCountry}
                fuelType={fuelType}
                currency={currency}
                fxRates={fx.rates}
                trends={trends}
              />
            }
          />
          <Route path="/rankings" element={rankingsElement} />
          <Route path={SQ_EUROPE_PATH} element={rankingsElement} />
          <Route path="/about" element={<AboutPage lang={lang} />} />
          <Route path="/contact" element={<ContactPage lang={lang} />} />
          <Route path="/privacy" element={<PrivacyPage lang={lang} />} />
          <Route path="/terms" element={<TermsPage lang={lang} />} />
          <Route path="/editorial-policy" element={<EditorialPolicyPage lang={lang} />} />
          <Route path="/disclaimer" element={<DisclaimerPage lang={lang} />} />
          <Route
            path="/fuel-quiz"
            element={<FuelQuizPage lang={lang} data={data} loading={loading} />}
          />
          <Route
            path="/daily-challenge"
            element={<DailyChallengePage lang={lang} data={data} loading={loading} />}
          />
          <Route path="/market-report" element={<MarketReportPage lang={lang} data={data} />} />
          <Route path="/insights" element={<InsightsIndexPage lang={lang} />} />
          <Route path="/insights/:articleSlug" element={<InsightArticlePage lang={lang} />} />
          <Route path="/methodology" element={<MethodologyPage t={t} lang={lang} />} />
          <Route path="/how-fuel-prices-work" element={<HowFuelPricesWorkPage t={t} lang={lang} />} />
          <Route path="/europe-fuel-comparison" element={<EuropeFuelComparisonPage t={t} lang={lang} />} />
          <Route path="/trip-cost-calculator" element={<TripCostCalculatorPage lang={lang} data={data} fxRates={fx.rates} loading={loading} />} />
          <Route path="/fuel-detour-calculator" element={<FuelDetourCalculatorPage lang={lang} data={data} allPerEur={fx.rates?.ALL ?? DEFAULT_ALL_PER_EUR} />} />
          <Route path="/albania-car-rental-guide" element={<AlbaniaCarRentalGuidePage lang={lang} data={data} />} />
          <Route path="/road-trip-fuel-guide" element={<RoadTripFuelGuidePage t={t} lang={lang} />} />
          <Route path="/road-status" element={<RoadStatusRoute lang={lang} />} />
          <Route path="/road-status/:routeSlug" element={<RoadStatusRoute lang={lang} />} />
          <Route path={SQ_ROADS_PATH} element={<RoadStatusRoute lang={lang} />} />
          <Route path={`${SQ_ROADS_PATH}/:routeSlug`} element={<RoadStatusRoute lang={lang} />} />
          <Route path="/fuel-prices/:countrySlug" element={countryElement()} />
          {EU_COUNTRIES.map((country) => <Route key={country.slug} path={sqCountryPath(country)} element={countryElement(country.slug)} />)}
          <Route path={SR_KOSOVO_PATH} element={<KosovoSrPage />} />
          <Route path={FRANCE_TOOL_PATH} element={<FranceStationsPage />} />
          <Route path="*" element={<NotFoundPage t={t} />} />
        </Routes>
        <Footer t={t} lang={lang} dataAsOf={data?.as_of ?? null} />
        </Suspense>
      </div>
    </div></MonetizationProvider>
  );
}
