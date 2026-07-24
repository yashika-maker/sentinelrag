import type { CSSProperties } from "react";
import { MoonIcon, SunIcon } from "../lib/icons";
import type { Theme } from "../lib/useTheme";

export function ThemeToggle({
  theme,
  onToggle,
  style,
}: {
  theme: Theme;
  onToggle: () => void;
  style?: CSSProperties;
}) {
  return (
    <button
      onClick={onToggle}
      aria-label="Toggle theme"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: "38px",
        height: "38px",
        borderRadius: "11px",
        border: "1px solid var(--border)",
        background: "var(--surface)",
        color: "var(--text-2)",
        cursor: "pointer",
        ...style,
      }}
    >
      {theme === "dark" ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}
