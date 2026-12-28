import { PLANNER, SQ_PLANNER, SQ_TRIP, SQ_STATIONS, SQ_KOSOVO, SQ_BOARD, fuelPages } from "./config/growth";
import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./app/App";
import { SQ_ALBANIA_PATH } from "./config/localizedAlbania";
import { normalizeCanonicalPath } from "./utils/canonical";
import { FRANCE_TOOL_PATH } from "./config/franceTool";
import { SR_KOSOVO_PATH } from "./config/srKosovo";
import { SQ_COUNTRY_PREFIX, SQ_EUROPE_PATH, SQ_HOME_PATH, SQ_ROADS_PATH } from "./config/sqPaths";
import "./styles/global.css";
import "./styles/growth.css";
import "./styles/road.css";
import "./styles/station-pilot.css";

// Loading the route chunk before hydrating lets React adopt the prerendered HTML in one pass.
function preloadInitialRoute(path: string): Promise<unknown> {
  if (path.startsWith("/fuel-prices/")) return import("./pages/CountryFuelPricesPage");
  if (path.startsWith("/road-status") || path.startsWith(SQ_ROADS_PATH)) return import("./pages/RoadStatusPage");
  if (path.startsWith(SQ_COUNTRY_PREFIX) && path !== SQ_ALBANIA_PATH) return import("./pages/CountryFuelPricesPage");
  if (path.startsWith("/insights/")) return import("./pages/InsightArticlePage");
  if (path === PLANNER || path === SQ_PLANNER) return import("./pages/FuelPlanner");
  if (path === SQ_BOARD || path === SQ_KOSOVO || fuelPages.some(page => page.path === path)) return import("./pages/AlbanianGuide");
  switch (path) {
    case "/":
    case SQ_HOME_PATH: return Promise.resolve();
    case FRANCE_TOOL_PATH: return import("./pages/FranceStationsPage");
    case SR_KOSOVO_PATH: return import("./pages/KosovoSrPage");
    case SQ_ALBANIA_PATH: return import("./pages/AlbaniaSqPage");
    case SQ_STATIONS:
    case "/stations": return import("./pages/StationsPage");
    case "/compare": return import("./pages/ComparePage");
    case "/rankings":
    case SQ_EUROPE_PATH: return import("./pages/RankingsPage");
    case "/about": return import("./pages/AboutPage");
    case "/contact": return import("./pages/ContactPage");
    case "/privacy": return import("./pages/PrivacyPage");
    case "/terms": return import("./pages/TermsPage");
    case "/editorial-policy": return import("./pages/EditorialPolicyPage");
    case "/disclaimer": return import("./pages/DisclaimerPage");
    case "/fuel-quiz": return import("./pages/FuelQuizPage");
    case "/daily-challenge": return import("./pages/DailyChallengePage");
    case "/market-report": return import("./pages/MarketReportPage");
    case "/insights": return import("./pages/InsightsIndexPage");
    case "/methodology": return import("./pages/MethodologyPage");
    case "/how-fuel-prices-work": return import("./pages/HowFuelPricesWorkPage");
    case "/europe-fuel-comparison": return import("./pages/EuropeFuelComparisonPage");
    case SQ_TRIP:
    case "/trip-cost-calculator": return import("./pages/TripCostCalculatorPage");
    case "/fuel-detour-calculator": return import("./pages/FuelDetourCalculatorPage");
    case "/albania-car-rental-guide": return import("./pages/AlbaniaCarRentalGuidePage");
    case "/road-trip-fuel-guide": return import("./pages/RoadTripFuelGuidePage");
    default: return import("./pages/NotFoundPage");
  }
}

const initialPath = normalizeCanonicalPath(window.location.pathname);
const rootElement = document.getElementById("root")!;
const app = <StrictMode><BrowserRouter><App /></BrowserRouter></StrictMode>;
// The SPA fallback serves the homepage HTML for unknown paths; only adopt HTML rendered for this path.
const prerendered = rootElement.dataset.ssr === initialPath;
void preloadInitialRoute(initialPath).catch(() => undefined).then(() => {
  if (prerendered) hydrateRoot(rootElement, app);
  else createRoot(rootElement).render(app);
});
