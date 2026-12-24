import { useEffect, useState, useSyncExternalStore, type RefObject } from "react";

export type SceneTheme = "day" | "dusk";
export type SceneLayout = "wide" | "tall";

export const WIDE_QUERY = "(min-width: 1200px), (min-width: 960px) and (min-aspect-ratio: 5/4)";

const readTheme = (): SceneTheme => document.documentElement.dataset.theme === "light" ? "day" : "dusk";
const readLayout = (): SceneLayout => window.matchMedia(WIDE_QUERY).matches ? "wide" : "tall";

const subscribeTheme = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
};

const subscribeLayout = (onChange: () => void) => {
  const query = window.matchMedia(WIDE_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/** Light theme shows the golden-hour plates, dark theme the twilight plates. Prerendered HTML uses dusk. */
export function useSceneTheme(): SceneTheme {
  return useSyncExternalStore(subscribeTheme, readTheme, () => "dusk");
}

/** Prerendered HTML uses the tall (mobile) scene; wide screens switch once hydrated. */
export function useSceneLayout(): SceneLayout {
  return useSyncExternalStore(subscribeLayout, readLayout, () => "tall");
}

/** Becomes true once the element has been meaningfully visible, then stops observing. */
export function useSeenOnce(ref: RefObject<Element | null>, threshold = 0.35) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        setSeen(true);
        observer.disconnect();
      }
    }, { threshold });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, seen, threshold]);
  return seen;
}
