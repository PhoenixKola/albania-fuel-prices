import type { RouteConfig } from "../src/config/routes";
import { SQ_ALBANIA_PATH } from "../src/config/localizedAlbania";
import { regionalFuelReport } from "../src/config/regionalFuel";
import { regionalUpdate } from "../src/config/regionalNotices";

// Only include sources actually rendered in the static page, never the build clock.
export function pageLastmod(route: RouteConfig, euDate: string) {
  const dates = [route.lastmod, route.priceBearing ? euDate : undefined];
  if (route.path === "/market-report") dates.push(regionalFuelReport().asOf ?? undefined);
  if (["/", SQ_ALBANIA_PATH, "/trip-cost-calculator"].includes(route.path)) dates.push(regionalUpdate("AL"));
  if (route.path === "/") dates.push(regionalUpdate("XK"));
  return dates.filter((date): date is string => !!date).sort().at(-1) ?? euDate;
}
