import { useEffect, useRef, useState } from "react";
import { isProductionHost, monetization } from "../config/monetization";

export type Action = "rental" | "trip" | "detour" | "directions" | "android" | "share" | "english" | "albanian" | "budget" | "alert" | "widget";
export function countAction(action: Action) {
  if (typeof window === "undefined" || !monetization.production || !isProductionHost(location.hostname)
    || navigator.doNotTrack === "1" || ("globalPrivacyControl" in navigator && navigator.globalPrivacyControl)) return;
  void fetch("/api/count/" + action, { method: "POST", credentials: "omit", referrerPolicy: "origin", keepalive: true }).catch(() => {});
}

export function linkAction(event: MouseEvent) {
  const link = event.target instanceof Element ? event.target.closest("a") : null;
  if (!link) return;
  if (link.closest("[data-rental-placement]")) countAction("rental");
  else if (link.hostname === "play.google.com") countAction("android");
  else if (link.hostname === "www.google.com" && link.pathname.startsWith("/maps")) countAction("directions");
  else if (link.hostname === "wa.me") countAction("share");
}

// One usable result per tool visit, excluding the pre-filled default.
export function useCalculationEvent(action: "trip" | "detour" | "budget", valid: boolean) {
  const [edited, setEdited] = useState(false);
  const sent = useRef(false);
  useEffect(() => {
    if (!valid || !edited || sent.current) return;
    const timer = window.setTimeout(() => {
      sent.current = true;
      countAction(action);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [action, valid, edited]);
  return () => setEdited(true);
}
