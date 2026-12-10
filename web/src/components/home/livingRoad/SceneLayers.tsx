import { useEffect, useRef, type RefObject } from "react";
import { roadPathData, type Road } from "./roadPath";
import { RoadMotion } from "./roadMotion";
import { CAR_ART, type SceneArt } from "./scenes";
import type { SceneTheme } from "./useSceneEnvironment";

type PlateProps = {
  art: SceneArt;
  theme: SceneTheme;
  sizes: string;
  priority?: boolean;
  className?: string;
};

/** The photographic plate, painted over its own blurred placeholder so the scene is never blank. */
export function ScenePlate({ art, theme, sizes, priority = false, className = "" }: PlateProps) {
  const pic = art[theme];
  return (
    <div className={`lrPlate ${className}`} style={{ ["--lr-ph" as string]: `url("${art.placeholder[theme]}")` }} aria-hidden="true">
      <picture key={pic.fallback}>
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
      </picture>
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
  return (
    <div ref={carRef} className="lrCar" data-facing="left" style={{ ["--car-base" as string]: carBase }} aria-hidden="true">
      <div className="lrCarBody">
        <span className="lrCarShadow" />
        <picture>
          <source type="image/avif" srcSet={art.avif} />
          <img className="lrCarImg" src={art.webp} alt="" decoding="async" draggable={false} />
        </picture>
        <picture>
          <source type="image/avif" srcSet={art.avif} />
          <img className="lrCarImg is-mirrored" src={art.webp} alt="" decoding="async" draggable={false} />
        </picture>
      </div>
    </div>
  );
}
