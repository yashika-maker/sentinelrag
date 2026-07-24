import type { ReactNode } from "react";

/** Render answer text with inline [chunk N] citation pills. */
export function renderBody(text: string): ReactNode {
  const parts = String(text || "").split(/(\[chunk \d+\])/g);
  return (
    <span>
      {parts.map((p, i) => {
        const m = p.match(/\[chunk (\d+)\]/);
        if (m) {
          return (
            <sup
              key={i}
              title={"Source " + m[1]}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                minWidth: "16px",
                height: "16px",
                padding: "0 4px",
                margin: "0 2px",
                fontFamily: "var(--font-mono)",
                fontSize: "10px",
                fontWeight: 500,
                color: "var(--accent)",
                background: "var(--accent-soft)",
                borderRadius: "5px",
                verticalAlign: "top",
                cursor: "default",
              }}
            >
              {m[1]}
            </sup>
          );
        }
        return <span key={i}>{p}</span>;
      })}
    </span>
  );
}

export function fmtTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const same = d.toDateString() === now.toDateString();
  const t = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return same ? t : d.toLocaleDateString([], { month: "short", day: "numeric" }) + " " + t;
}

export function fmtSize(kb: number): string {
  return kb >= 1024 ? (kb / 1024).toFixed(1) + " MB" : kb + " KB";
}
