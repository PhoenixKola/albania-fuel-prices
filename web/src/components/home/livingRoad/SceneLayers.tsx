import { useEffect, useRef, type RefObject } from "react";
import { roadPathData, type Road } from "./roadPath";
import { RoadMotion } from "./roadMotion";
import { CAR_ART, type SceneArt } from "./scenes";
import { useHydrated } from "../../../utils/hydration";
import { WIDE_QUERY, type SceneTheme } from "./useSceneEnvironment";

type PlateProps = {
  art: SceneArt;
  theme: SceneTheme;
  sizes: string;
  priority?: boolean;
  className?: string;
};

type PlateChoice = { art: SceneArt; sizes: string };

/** Before hydration, starts the hero plate download that matches the visitor's theme and screen. */
export function PlatePreload({ wide, tall }: { wide: PlateChoice; tall: PlateChoice }) {
  const hydrated = useHydrated();
  if (hydrated) return null;
  const pick = (choice: PlateChoice) => ({ day: choice.art.day.avif, dusk: choice.art.dusk.avif, sizes: choice.sizes });
  const config = JSON.stringify({ query: WIDE_QUERY, wide: pick(wide), tall: pick(tall) }).replace(/</g, "\\u003c");
  const code = `(function(){try{var c=${config},p=matchMedia(c.query).matches?c.wide:c.tall,l=document.createElement("link");`
    + `l.rel="preload";l.as="image";l.type="image/avif";l.fetchPriority="high";l.imageSizes=p.sizes;`
    + `l.imageSrcset=document.documentElement.dataset.theme==="light"?p.day:p.dusk;document.head.appendChild(l)}catch(e){}})()`;
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}

/** The photographic plate, painted over its own blurred placeholder so the scene is never blank. */
export function ScenePlate({ art, theme, sizes, priority = false, className = "" }: PlateProps) {
  const pic = art[theme];
  // Prerendered HTML cannot know the theme, so it shows only the placeholder, which CSS matches to the theme.
  const hydrated = useHydrated();
  return (
    <div className={`lrPlate ${className}`} style={{ ["--lr-ph-day" as string]: `url("${art.placeholder.day}")`, ["--lr-ph-dusk" as string]: `url("${art.placeholder.dusk}")` }} aria-hidden="true">
      {hydrated ? <picture key={pic.fallback}>
        <source type="image/avif" srcSet={pic.avif} sizes={sizes} />
        <img
          srcSet={pic.webp}
          sizes={sizes}
          src={pic.fallback}
          alt=""
          decoding={priority ? "auto" : "async"}
          fetchPriority={priority ? "high" : "auto"}
          loading={priority ? "eager" : "lazy"}
        />
      </picture> : null}
    </div>
  );
}

export function RouteTrail({ road, trailRef, className = "" }: { road: Road; trailRef: RefObject<SVGPathElement | null>; className?: string }) {
  const d = roadPathData(road);
  return (
    <svg className={`lrRoute ${className}`} viewBox={`0 0 ${road.width} ${road.height}`} preserveAspectRatio="none" aria-hidden="true">
      <path className="lrRouteAhead" d={d} pathLength={1} />
      <path ref={trailRef} className="lrRouteTravelled" d={d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1} />
    </svg>
  );
}

type CarProps = {
  road: Road;
  carBase: number;
  progress: number;
  theme: SceneTheme;
  trailRef?: RefObject<SVGPathElement | null>;
};

/**
 * The same car in every beat. Its pose comes from the authored road; React only
 * passes the target progress and the controller animates between targets.
 */
export function RoadCar({ road, carBase, progress, theme, trailRef }: CarProps) {
  const carRef = useRef<HTMLDivElement>(null);
  const motionRef = useRef<RoadMotion | null>(null);
  // Starting pose for a controller created on mount or after a layout switch.
  const latest = useRef(progress);

  useEffect(() => {
    const car = carRef.current;
    const stage = car?.parentElement;
    if (!car || !stage) return;
    const motion = new RoadMotion({ stage, car, trail: trailRef?.current ?? null }, { road, baseWidth: carBase }, motionRef.current?.progress ?? latest.current);
    motionRef.current = motion;
    return () => {
      motion.destroy();
    };
  }, [road, carBase, trailRef]);

  useEffect(() => {
    latest.current = progress;
    motionRef.current?.setTarget(progress);
  }, [progress]);

  const art = CAR_ART[theme];
  const hydrated = useHydrated();
  return (
    <div ref={carRef} className="lrCar" data-facing="left" style={{ ["--car-base" as string]: carBase }} aria-hidden="true">
      <div className="lrCarBody">
        <span className="lrCarShadow" />
        {hydrated ? <>
          <picture>
            <source type="image/avif" srcSet={art.avif} />
            <img className="lrCarImg" src={art.webp} alt="" decoding="async" draggable={false} />
          </picture>
          <picture>
            <source type="image/avif" srcSet={art.avif} />
            <img className="lrCarImg is-mirrored" src={art.webp} alt="" decoding="async" draggable={false} />
          </picture>
        </> : null}
      </div>
    </div>
  );
}
