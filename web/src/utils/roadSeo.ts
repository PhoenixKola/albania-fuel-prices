import type { RoadRoute } from "../models/road";

export function roadRouteTitle(route: RoadRoute) {
  return `${route.from} to ${route.to} Road Conditions | Karburanti Sot`;
}

export function roadRouteDescription(route: RoadRoute) {
  return route.overallStatus === "UNKNOWN"
    ? `${route.title}: sourced road information, route sections, vehicle considerations and verification dates. Current route status is unknown.`
    : `${route.title}: review the stored restriction, affected section, vehicle limits, publication date and official source before departure.`;
}

export function roadRouteTitleSq(route: RoadRoute) {
  return `Gjendja e rrugës ${route.from} – ${route.to} | Karburanti Sot`;
}

export function roadRouteDescriptionSq(route: RoadRoute) {
  return route.overallStatus === "UNKNOWN"
    ? `Rruga ${route.from} – ${route.to}: burimet e kontrolluara, seksionet, udhëzimet për mjetet dhe data e verifikimit. Statusi aktual nuk dihet.`
    : `Rruga ${route.from} – ${route.to}: kufizimi i njoftuar, seksioni i prekur, kufijtë për mjetet dhe burimi zyrtar para nisjes.`;
}
