import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { Link } from "react-router-dom";
import type { Lang } from "../../models/i18n";
import type { CountryPrices, FuelType, LatestEurope } from "../../models/fuel";
import type { TDict } from "../../locales";
import type { Currency } from "../../models/currency";
import type { FxRates } from "../../utils/currency";
import { PlatePreload, RoadCar, RouteTrail, ScenePlate } from "../home/livingRoad/SceneLayers";
import { StationBoard, StationSignals } from "../home/livingRoad/StationBoard";
import { boardDating } from "../home/livingRoad/boardModel";
import { TALL_SCENE, WIDE_SCENE, pct, type Rect, type StationScene } from "../home/livingRoad/scenes";
import { useSceneLayout, useSceneTheme } from "../home/livingRoad/useSceneEnvironment";
import { useHydrated } from "../../utils/hydration";
import { prefersReducedMotion } from "../home/livingRoad/roadMotion";

// Dev-only scene lab (?lab). The DEV constant lets the production build drop the chunk entirely.
const WIDE_PLATE_SIZES = "max(100vw, 1100px)";
const TALL_PLATE_SIZES = "100vw";
const LivingRoadLab = import.meta.env.DEV ? lazy(() => import("../home/livingRoad/LivingRoadLab")) : null;
const labRequested = () => LivingRoadLab != null && typeof window !== "undefined" && new URLSearchParams(window.location.search).has("lab");

export type HomeHeroModel = {
  selectedPrice: number | null;
  country: string;
  fuelType: FuelType;
  rank: number | null;
  marketTotal: number;
  europeanAverage: number | null;
  averageDifference: number | null;
  weeklyDelta: number | null;
  updatedAt: string | null;
};

export type HomeFreshness = {
  state: "current" | "stale" | "unknown";
  shortLabel: string;
  detail: string;
};

type HeroIntroProps = {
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
  /** Schematic position of the car on the hero road; 0 keeps it parked at the pump. */
  carProgress: number;
  onEstimate: (event: MouseEvent<HTMLAnchorElement>) => void;
};

const copy = {
  en: {
    titleLines: ["Know the fuel cost", "before the road starts."],
    estimate: "Estimate this trip",
    tripCalculator: "Trip cost calculator",
    scope: "Country-level reference prices. Individual stations may differ.",
  },
  sq: {
    titleLines: ["Njihe koston e karburantit", "para se të nisë rruga."],
    estimate: "Vlerëso udhëtimin",
    tripCalculator: "Llogaritësi i udhëtimit",
    scope: "Çmime orientuese kombëtare. Çmimet në stacione të veçanta mund të ndryshojnë.",
  },
} as const;

const PUMP_CODE: Record<FuelType, string> = { gasoline95: "95", diesel: "D", lpg: "LPG" };
const OPENING_KEY = "karburanti-living-road-opened";

function rectVars(rect: Rect, scene: StationScene): CSSProperties {
  return {
    ["--rx" as string]: rect.x / scene.width,
    ["--ry" as string]: rect.y / scene.height,
    ["--rw" as string]: rect.w / scene.width,
    ["--rh" as string]: rect.h / scene.height,
  };
}

function rectBox(rect: Rect, scene: StationScene): CSSProperties {
  return { left: pct(rect.x, scene.width), top: pct(rect.y, scene.height), width: pct(rect.w, scene.width), height: pct(rect.h, scene.height) };
}

/** One opening per browser session; return visits and reduced motion get the settled scene. */
function claimOpening() {
  if (typeof window === "undefined" || prefersReducedMotion()) return false;
  try {
    if (window.sessionStorage.getItem(OPENING_KEY) === "1") return false;
    window.sessionStorage.setItem(OPENING_KEY, "1");
  } catch {
    return false;
  }
  return true;
}

export default function HeroIntro(props: HeroIntroProps) {
  const { t, lang, model, data, loading, selected, freshness, carProgress, onEstimate } = props;
  const c = copy[lang];
  const theme = useSceneTheme();
  const layout = useSceneLayout();
  const scene = layout === "wide" ? WIDE_SCENE : TALL_SCENE;
  const trailRef = useRef<SVGPathElement>(null);
  const hydrated = useHydrated();
  // The opening plays only when the hero mounts in the browser, not when React adopts prerendered HTML.
  const [opening] = useState(() => hydrated && claimOpening());
  const [ready, setReady] = useState(false);
  const lab = hydrated && labRequested();
  const [labProgress, setLabProgress] = useState<number | null>(null);
  const { shown } = boardDating({ data, selected, lang, freshness });

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setReady(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const plateSizes = layout === "wide" ? WIDE_PLATE_SIZES : TALL_PLATE_SIZES;
  const pumpCode = PUMP_CODE[model.fuelType];

  const head = (
    <div className="lrHeroHead">
      <div className="homeEyebrow lrHeroEyebrow">
        <span className={`homeStatusDot homeStatusDot-${shown.state}`} aria-hidden="true" />
        {t.homeCockpitKicker}
      </div>
      <h1 id="home-hero-title" className="lrHeroTitle" aria-label={t.homeCockpitTitle}>
        {c.titleLines.map((line) => <span key={line} aria-hidden="true">{line}</span>)}
      </h1>
    </div>
  );
  const body = (
    <div className="lrHeroBody">
      <p className="lrHeroText">{t.homeCockpitSubtitle}</p>
      <div className="lrHeroActions">
        <a className="homeButton homeButtonPrimary" href="#journey" onClick={onEstimate}>{c.estimate}<span aria-hidden="true">↓</span></a>
        <Link className="homeButton homeButtonGhost" to="/stations">{t.homeCockpitSecondaryCta}<span aria-hidden="true">→</span></Link>
      </div>
      <nav className="lrHeroLinks" aria-label={t.homeQuickLinksLabel}>
        <a href="#price-tool">{t.homeAlbaniaPricesCta}</a>
        <Link to="/trip-cost-calculator">{c.tripCalculator}</Link>
        <Link to="/compare">{t.navCompare}</Link>
        <Link to="/rankings">{t.homeEuropeRankingsCta}</Link>
      </nav>
      <p className="lrHeroScope">{c.scope}</p>
    </div>
  );

  return (
    <section
      className={`lrHero lrHero-${layout}${opening ? " is-opening" : ""}`}
      data-ready={ready ? "true" : undefined}
      data-theme-art={theme}
      aria-labelledby="home-hero-title"
    >
      {layout === "wide" ? <div className="lrHeroCopy">{head}{body}</div> : head}

      <PlatePreload wide={{ art: WIDE_SCENE.art, sizes: WIDE_PLATE_SIZES }} tall={{ art: TALL_SCENE.art, sizes: TALL_PLATE_SIZES }} />
      <div className="lrScene">
        <div className="lrBand">
          <div className="lrStage">
            <ScenePlate art={scene.art} theme={theme} sizes={plateSizes} priority />
            <RouteTrail road={scene.road} trailRef={trailRef} />
            <RoadCar road={scene.road} carBase={scene.carBase} progress={labProgress ?? carProgress} theme={theme} trailRef={trailRef} />
            {scene.occluder ? (
              <div className="lrOccluder" style={{ clipPath: scene.occluder }} aria-hidden="true">
                <ScenePlate art={scene.art} theme={theme} sizes={plateSizes} priority className="lrOccluderPlate" />
              </div>
            ) : null}
            <span key={`${model.fuelType}-${theme}`} className="lrPumpLight" style={rectBox(scene.pump, scene)} aria-hidden="true">{pumpCode}</span>
          </div>
        </div>
        <div className="lrSignSlot" style={rectVars(scene.sign, scene)}>
          <StationBoard {...props} />
          {scene.strip ? null : <StationSignals t={t} lang={lang} model={model} pending={loading && !data} />}
        </div>
        {scene.strip ? (
          <div className="lrStripSlot" style={rectVars(scene.strip, scene)}>
            <StationSignals t={t} lang={lang} model={model} pending={loading && !data} />
          </div>
        ) : null}
      </div>

      {layout === "wide" ? null : body}
      {lab && LivingRoadLab ? (
        <Suspense fallback={null}>
          <LivingRoadLab layout={layout} theme={theme} progress={labProgress ?? carProgress} onProgress={setLabProgress} />
        </Suspense>
      ) : null}
    </section>
  );
}
