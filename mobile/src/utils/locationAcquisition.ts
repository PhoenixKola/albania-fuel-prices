import { validPosition, withTimeout, type Coords, type PositionLike } from "./locationPolicy";

export type LocationOutcome = { changed: boolean; issue: "servicesOff" | "noFix" | null; cancelled?: boolean };
export type LocationSource = "lastKnown" | "device";

export function permissionStep(status: "unknown" | "granted" | "denied", canAskAgain: boolean) {
  return status === "granted" ? "locate" : status === "denied" && !canAskAgain ? "settings" : "prompt";
}

export async function acquireLocation(
  api: {
    servicesEnabled: () => Promise<boolean>;
    recent: () => Promise<PositionLike | null>;
    fresh: () => Promise<PositionLike | null>;
  },
  onFix: (coords: Coords, source: LocationSource) => boolean,
  isCurrent: () => boolean,
  limits = { services: 2500, recent: 2500, fresh: 9000 },
): Promise<LocationOutcome> {
  try {
    const servicesOn = await withTimeout(api.servicesEnabled(), limits.services);
    if (!isCurrent()) return { changed: false, issue: null, cancelled: true };
    if (!servicesOn) return { changed: false, issue: "servicesOff" };

    // A slow cache read must not hold up an already available GPS fix.
    const fresh = withTimeout(api.fresh(), limits.fresh).then(pos => validPosition(pos)).catch(() => null);
    const recent = withTimeout(api.recent(), limits.recent).then(pos => validPosition(pos, true)).catch(() => null);
    const first = await Promise.race([
      fresh.then(coords => ({ source: "device" as const, coords })),
      recent.then(coords => ({ source: "lastKnown" as const, coords })),
    ]);
    if (!isCurrent()) return { changed: false, issue: null, cancelled: true };
    if (first.source === "device" && first.coords) {
      return { changed: onFix(first.coords, "device"), issue: null };
    }
    const recentFix = await recent;
    if (!isCurrent()) return { changed: false, issue: null, cancelled: true };
    let changed = recentFix ? onFix(recentFix, "lastKnown") : false;
    const current = await fresh;
    if (!isCurrent()) return { changed: false, issue: null, cancelled: true };
    if (current) changed = onFix(current, "device") || changed;
    return { changed, issue: !current && !recentFix ? "noFix" : null };
  } catch {
    return { changed: false, issue: isCurrent() ? "noFix" : null };
  }
}
