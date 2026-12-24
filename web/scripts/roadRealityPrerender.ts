import { ROAD_ROUTES } from "../src/data/roadRoutes";
import { roadRouteDescription, roadRouteDescriptionSq, roadRouteTitle, roadRouteTitleSq } from "../src/utils/roadSeo";
import { SQ_LOCALIZED_PUBLISHED, SQ_ROADS_PATH } from "../src/config/sqPaths";

/** Prerender metadata for each route's status page in English and Albanian; the index pages live in src/config/routes.ts. */
export function buildRoadRealityPrerenderRoutes() {
  return ROAD_ROUTES.flatMap((route) => [
    {
      path: `/road-status/${route.slug}`,
      title: roadRouteTitle(route),
      description: roadRouteDescription(route),
      jsonLdType: "WebPage" as const,
      datePublished: "2026-09-10",
      dateModified: route.lastCheckedAt.slice(0, 10),
      noindex: !route.indexable,
    },
    {
      path: `${SQ_ROADS_PATH}/${route.slug}`,
      title: roadRouteTitleSq(route),
      description: roadRouteDescriptionSq(route),
      jsonLdType: "WebPage" as const,
      datePublished: SQ_LOCALIZED_PUBLISHED,
      dateModified: route.lastCheckedAt.slice(0, 10),
      noindex: !route.indexable,
    },
  ]);
}
