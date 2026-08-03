import type { ReactNode } from "react";

/** Render answer text with inline [chunk N] citation pills and **bold** markdown. */
export function renderBody(text: string): ReactNode {
  // Split on either a [chunk N] citation or a **bold** span, keeping the delimiters.
  const parts = String(text || "").split(/(\[chunk \d+\]|\*\*[^*\n]+\*\*)/g);
  return (
    <span>
      {parts.map((p, i) => {
        const cite = p.match(/\[chunk (\d+)\]/);
        if (cite) {
          return (
            <sup
              key={i}
              title={"Source " + cite[1]}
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
              {cite[1]}
            </sup>
          );
        }
        const bold = p.match(/^\*\*([^*\n]+)\*\*$/);
        if (bold) {
          return (
            <strong key={i} style={{ fontWeight: 700, color: "var(--text)" }}>
              {bold[1]}
            </strong>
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
