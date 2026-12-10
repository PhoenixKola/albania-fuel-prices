/**
 * Authored road centerlines for the homepage scene, sampled by travelled distance
 * so the car moves at a believable speed along curves of any length.
 * Coordinates are in the artwork's own pixel space; `w` is the car width at that
 * point as a fraction of the artwork width (perspective scale).
 */
export type RoadNode = { x: number; y: number; w: number };
export type RoadPose = { x: number; y: number; w: number; dx: number; dy: number };
export type Road = { width: number; height: number; points: RoadPose[]; lengths: number[]; total: number; screen: number[] };

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

export function buildRoad(nodes: RoadNode[], width: number, height: number, stepsPerSegment = 40): Road {
  if (nodes.length < 2) throw new Error("A road needs at least two nodes");
  const raw: Omit<RoadPose, "dx" | "dy">[] = [];
  for (let i = 0; i < nodes.length - 1; i += 1) {
    const p0 = nodes[Math.max(0, i - 1)];
    const p1 = nodes[i];
    const p2 = nodes[i + 1];
    const p3 = nodes[Math.min(nodes.length - 1, i + 2)];
    for (let s = 0; s < stepsPerSegment; s += 1) {
      const t = s / stepsPerSegment;
      raw.push({
        x: catmullRom(p0.x, p1.x, p2.x, p3.x, t),
        y: catmullRom(p0.y, p1.y, p2.y, p3.y, t),
        w: p1.w + (p2.w - p1.w) * t,
      });
    }
  }
  const last = nodes[nodes.length - 1];
  raw.push({ x: last.x, y: last.y, w: last.w });

  const lengths = [0];
  const screen = [0];
  for (let i = 1; i < raw.length; i += 1) {
    screen.push(screen[i - 1] + Math.hypot(raw[i].x - raw[i - 1].x, raw[i].y - raw[i - 1].y));
    // Partly perspective-weighted, so distant stretches are not crossed in a blink
    // yet the car does not crawl for most of the journey near the horizon.
    const scale = Math.sqrt((raw[i].w + raw[i - 1].w) / 2) || 1;
    lengths.push(lengths[i - 1] + Math.hypot(raw[i].x - raw[i - 1].x, raw[i].y - raw[i - 1].y) / scale);
  }
  const points = raw.map((point, i) => {
    const a = raw[Math.max(0, i - 1)];
    const b = raw[Math.min(raw.length - 1, i + 1)];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { ...point, dx: (b.x - a.x) / len, dy: (b.y - a.y) / len };
  });
  return { width, height, points, lengths, total: lengths[lengths.length - 1], screen };
}

function locate(road: Road, progress: number) {
  const p = Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 0));
  const target = p * road.total;
  let lo = 0;
  let hi = road.lengths.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (road.lengths[mid] <= target) lo = mid;
    else hi = mid;
  }
  const span = road.lengths[hi] - road.lengths[lo] || 1;
  return { lo, hi, t: Math.min(1, Math.max(0, (target - road.lengths[lo]) / span)) };
}

/** Share of the drawn centerline (in artwork pixels) behind the car at `progress`. */
export function geometricFraction(road: Road, progress: number): number {
  const { lo, hi, t } = locate(road, progress);
  const total = road.screen[road.screen.length - 1] || 1;
  return (road.screen[lo] + (road.screen[hi] - road.screen[lo]) * t) / total;
}

/** Pose at normalized travelled distance `progress` (0 = start, 1 = end). */
export function sampleRoad(road: Road, progress: number): RoadPose {
  const { lo, hi, t } = locate(road, progress);
  const a = road.points[lo];
  const b = road.points[hi];
  const mix = (u: number, v: number) => u + (v - u) * t;
  const dx = mix(a.dx, b.dx);
  const dy = mix(a.dy, b.dy);
  const len = Math.hypot(dx, dy) || 1;
  return { x: mix(a.x, b.x), y: mix(a.y, b.y), w: mix(a.w, b.w), dx: dx / len, dy: dy / len };
}

/** SVG path data for the sampled centerline, from `from` to `to` progress. */
export function roadPathData(road: Road, from = 0, to = 1): string {
  const steps = 120;
  const parts: string[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const pose = sampleRoad(road, from + (to - from) * (i / steps));
    parts.push(`${i === 0 ? "M" : "L"}${pose.x.toFixed(1)} ${pose.y.toFixed(1)}`);
  }
  return parts.join(" ");
}

export const JOURNEY_MAX_KM = 1000;

/**
 * Schematic position along the illustrated road for a trip distance. It is not a
 * map: short trips stay near the station and longer ones approach the horizon.
 */
export function journeyProgress(km: number): number {
  if (!Number.isFinite(km) || km <= 0) return 0;
  const capped = Math.min(km, JOURNEY_MAX_KM);
  return Math.log1p(capped / 25) / Math.log1p(JOURNEY_MAX_KM / 25);
}
