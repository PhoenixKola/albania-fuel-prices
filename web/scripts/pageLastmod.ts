import { isGrowthPage, SQ_KOSOVO, SQ_STATIONS, SQ_PLANNER, PLANNER } from "../src/config/growth";
import type { RouteConfig } from "../src/config/routes";
import { SQ_ALBANIA_PATH } from "../src/config/localizedAlbania";
import { SQ_HOME_PATH } from "../src/config/sqPaths";
import { SR_KOSOVO_PATH } from "../src/config/srKosovo";
import { regionalFuelReport } from "../src/config/regionalFuel";
import { regionalUpdate } from "../src/config/regionalNotices";

// Only include sources actually rendered in the static page, never the build clock.
export function pageLastmod(route: RouteConfig, euDate: string) {
  const dates = [route.lastmod, route.priceBearing ? euDate : undefined];
  if (isGrowthPage(route.path) && route.path !== SQ_STATIONS) {
    dates.push(regionalUpdate(route.path === SQ_KOSOVO ? "XK" : "AL"));
    if (route.path === PLANNER || route.path === SQ_PLANNER) dates.push(regionalUpdate("XK"));
  }
  if (route.path === SR_KOSOVO_PATH) dates.push(regionalUpdate("XK"));
  if (route.path === "/market-report") dates.push(regionalFuelReport().asOf ?? undefined);
  if (["/", SQ_HOME_PATH, SQ_ALBANIA_PATH, "/trip-cost-calculator", "/fuel-detour-calculator"].includes(route.path)) dates.push(regionalUpdate("AL"));
  if (route.path === "/" || route.path === SQ_HOME_PATH) dates.push(regionalUpdate("XK"));
  if (route.path === "/methodology") dates.push(euDate, regionalUpdate("AL"), regionalUpdate("XK"));
  return dates.filter((date): date is string => !!date).sort().at(-1) ?? euDate;
}
