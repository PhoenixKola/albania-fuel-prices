import { geometricFraction, sampleRoad, type Road } from "./roadPath";

type Elements = {
  stage: HTMLElement;
  car: HTMLElement;
  trail?: SVGElement | null;
};

export type RoadMotionOptions = {
  road: Road;
  /** Car width (fraction of artwork width) at which the car element is laid out. */
  baseWidth: number;
  /** Heading x-component above which the mirrored cutout is shown. */
  flipThreshold?: number;
  onSettle?: (progress: number) => void;
};

/** Critically damped spring; the dev lab may retune it, production never does. */
export const motionTuning = { stiffness: 26 };
const EPSILON = 0.0004;

export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * One controller per car. React only sets targets; the controller owns the frame
 * loop, writes transforms directly, and stops as soon as the car settles or the
 * scene leaves the viewport.
 */
export class RoadMotion {
  private els: Elements;
  private opts: RoadMotionOptions;
  private position = 0;
  private velocity = 0;
  private target = 0;
  private frame = 0;
  private last = 0;
  private visible = true;
  private stageWidth = 0;
  private stageHeight = 0;
  private flipped = false;
  private resizeObserver: ResizeObserver | null = null;
  private intersectionObserver: IntersectionObserver | null = null;

  constructor(els: Elements, opts: RoadMotionOptions, initial = 0) {
    this.els = els;
    this.opts = opts;
    this.position = initial;
    this.target = initial;
    this.measure();
    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => {
        this.measure();
        this.render();
      });
      this.resizeObserver.observe(els.stage);
    }
    if (typeof IntersectionObserver !== "undefined") {
      this.intersectionObserver = new IntersectionObserver(([entry]) => {
        this.visible = entry?.isIntersecting ?? true;
        if (!this.visible) this.snap();
        else this.kick();
      });
      this.intersectionObserver.observe(els.stage);
    }
    this.render();
  }

  get progress() {
    return this.position;
  }

  get isMoving() {
    return this.frame !== 0;
  }

  setRoad(road: Road, baseWidth: number) {
    this.opts = { ...this.opts, road, baseWidth };
    this.render();
  }

  setTarget(progress: number, instant = false) {
    this.target = Math.min(1, Math.max(0, progress));
    if (instant || !this.visible || prefersReducedMotion()) {
      this.snap();
      return;
    }
    this.kick();
  }

  destroy() {
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.resizeObserver?.disconnect();
    this.intersectionObserver?.disconnect();
  }

  private snap() {
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.position = this.target;
    this.velocity = 0;
    this.render();
    this.opts.onSettle?.(this.position);
  }

  private kick() {
    if (this.frame || Math.abs(this.target - this.position) < EPSILON) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    // Clamp long frames (tab switches, slow devices) so the spring never overshoots wildly.
    const dt = Math.min(0.05, Math.max(0.001, (now - this.last) / 1000));
    this.last = now;
    const { stiffness } = motionTuning;
    const accel = stiffness * (this.target - this.position) - 2 * Math.sqrt(stiffness) * this.velocity;
    this.velocity += accel * dt;
    this.position += this.velocity * dt;
    if (Math.abs(this.target - this.position) < EPSILON && Math.abs(this.velocity) < EPSILON * 4) {
      this.frame = 0;
      this.position = this.target;
      this.velocity = 0;
      this.render();
      this.opts.onSettle?.(this.position);
      return;
    }
    this.render();
    this.frame = requestAnimationFrame(this.tick);
  };

  private measure() {
    const rect = this.els.stage.getBoundingClientRect();
    this.stageWidth = rect.width;
    this.stageHeight = rect.height;
    // Route strokes are drawn in artwork units; this keeps them a constant on-screen width.
    if (rect.width > 0) this.els.stage.style.setProperty("--lr-px", (this.opts.road.width / rect.width).toFixed(4));
  }

  private render() {
    const { road, baseWidth, flipThreshold = 0.28 } = this.opts;
    const pose = sampleRoad(road, this.position);
    const x = (pose.x / road.width) * this.stageWidth;
    const y = (pose.y / road.height) * this.stageHeight;
    const scale = pose.w / baseWidth;
    const car = this.els.car;
    car.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
    const flip = pose.dx > flipThreshold;
    if (flip !== this.flipped) {
      this.flipped = flip;
      car.dataset.facing = flip ? "right" : "left";
    }
    if (this.els.trail) this.els.trail.style.strokeDashoffset = (1 - geometricFraction(road, this.position)).toFixed(4);
  }
}
