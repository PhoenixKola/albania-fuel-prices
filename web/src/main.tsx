import { PLANNER, SQ_PLANNER, SQ_TRIP, SQ_STATIONS, SQ_KOSOVO, SQ_BOARD, fuelPages } from "./config/growth";
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, useLocation } from "react-router-dom";
import App from "./app/App";
import { SQ_ALBANIA_PATH } from "./config/localizedAlbania";
import { normalizeCanonicalPath } from "./utils/canonical";
import { FRANCE_TOOL_PATH } from "./config/franceTool";
import "./styles/global.css";
import "./styles/growth.css";
import "./styles/road.css";
import "./styles/station-pilot.css";

function revealMountedHomepage() {
  if (window.location.pathname !== "/") return;
  let attempts = 0;
  const revealWhenReady = () => {
    if (document.querySelector(".lrHero[data-ready]")) {
      // The hero paints its scene placeholder on mount, so expose it on the next frame.
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => document.documentElement.classList.remove("home-app-booting"));
      });
      return;
    }
    if (attempts >= 240) {
      document.documentElement.classList.remove("home-app-booting");
      return;
    }
    attempts += 1;
    window.requestAnimationFrame(revealWhenReady);
  };
  window.requestAnimationFrame(revealWhenReady);
}

// Directly loaded content routes already have useful prerendered HTML in #root.
// Keep those visible until their route chunk is ready. The homepage alone uses
// the boot guard above because its static editorial shell and cinematic hero
// intentionally have different layouts.
function preloadInitialRoute(path: string): Promise<unknown> {
  if (path.startsWith("/fuel-prices/")) return import("./pages/CountryFuelPricesPage");
  if (path.startsWith("/road-status")) return import("./pages/RoadStatusPage");
  if (path.startsWith("/insights/")) return import("./pages/InsightArticlePage");
  if (path === PLANNER || path === SQ_PLANNER) return import("./pages/FuelPlanner");
  if (path === SQ_BOARD || path === SQ_KOSOVO || fuelPages.some(page => page.path === path)) return import("./pages/AlbanianGuide");
  switch (path) {
    case "/": return Promise.resolve();
    case SQ_ALBANIA_PATH: return import("./pages/AlbaniaSqPage");
    case SQ_STATIONS:
    case "/stations": return import("./pages/StationsPage");
    case "/compare": return import("./pages/ComparePage");
    case "/rankings": return import("./pages/RankingsPage");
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
const loadFrance = () => import("./pages/FranceStationsPage");
const FranceStations = React.lazy(loadFrance);
export function Entry() {
  const { pathname } = useLocation();
  if (normalizeCanonicalPath(pathname) !== FRANCE_TOOL_PATH) return <App />;
  return <React.Suspense fallback={<p lang="fr" role="status">Chargement de l’outil…</p>}><FranceStations /></React.Suspense>;
}
void (initialPath === FRANCE_TOOL_PATH ? loadFrance() : preloadInitialRoute(initialPath)).catch(() => undefined).then(() => {
  ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <BrowserRouter>
        <Entry />
      </BrowserRouter>
    </React.StrictMode>
  );
  revealMountedHomepage();
});
