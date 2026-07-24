import { useCallback, useEffect, useState } from "react";

export type Theme = "light" | "dark";

export function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    let saved: Theme = "light";
    try {
      saved = (localStorage.getItem("sr_theme") as Theme) || "light";
    } catch (e) {
      /* no storage */
    }
    document.documentElement.dataset.theme = saved;
    setTheme(saved);
  }, []);

  const toggle = useCallback(() => {
    setTheme((prev) => {
      const next: Theme = prev === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try {
        localStorage.setItem("sr_theme", next);
      } catch (e) {
        /* no storage */
      }
      return next;
    });
  }, []);

  return [theme, toggle];
}
