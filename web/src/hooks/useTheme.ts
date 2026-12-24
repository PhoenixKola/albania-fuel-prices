import { useCallback, useEffect } from "react";
import type { Theme } from "../models/theme";
import { STORAGE_THEME_KEY } from "../config/constants";
import { useLocalStorageState } from "./useLocalStorageState";

const systemTheme = (): Theme =>
  window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";

export function useTheme() {
  const [stored, setTheme, ready] = useLocalStorageState<Theme | null>(STORAGE_THEME_KEY, null, {
    deserialize: (raw) => (raw === "dark" ? "dark" : "light"),
  });

  // Without a stored choice the system preference wins, as in the head script.
  const theme: Theme = !ready ? "light" : stored ?? systemTheme();

  // The head script already applied the theme before paint; only take over once hydrated.
  useEffect(() => {
    if (ready) document.documentElement.dataset.theme = theme;
  }, [theme, ready]);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [theme, setTheme]);

  return { theme, setTheme, toggleTheme };
}
