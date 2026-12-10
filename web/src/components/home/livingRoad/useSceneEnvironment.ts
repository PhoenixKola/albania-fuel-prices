import { useEffect, useState, type RefObject } from "react";

export type SceneTheme = "day" | "dusk";
export type SceneLayout = "wide" | "tall";

export const WIDE_QUERY = "(min-width: 1200px), (min-width: 960px) and (min-aspect-ratio: 5/4)";

function readTheme(): SceneTheme {
  return typeof document !== "undefined" && document.documentElement.dataset.theme === "light" ? "day" : "dusk";
}

function readLayout(): SceneLayout {
  return typeof window !== "undefined" && window.matchMedia(WIDE_QUERY).matches ? "wide" : "tall";
}

/** Light theme shows the golden-hour plates, dark theme the twilight plates. */
export function useSceneTheme(): SceneTheme {
  const [theme, setTheme] = useState<SceneTheme>(readTheme);
  useEffect(() => {
    const observer = new MutationObserver(() => setTheme(readTheme()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);
  return theme;
}

export function useSceneLayout(): SceneLayout {
  const [layout, setLayout] = useState<SceneLayout>(readLayout);
  useEffect(() => {
    const query = window.matchMedia(WIDE_QUERY);
    const update = () => setLayout(query.matches ? "wide" : "tall");
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return layout;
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
