import type { ReactNode } from "react";

const citePill = (n: string, key: string) => (
  <sup
    key={key}
    title={"Source " + n}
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
    {n}
  </sup>
);

/** Render inline markdown: **bold** and [chunk N] / [chunk N, chunk M] citations. */
function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const parts = text.split(/(\[chunk[^\]]*\]|\*\*[^*\n]+\*\*)/g);
  parts.forEach((p, i) => {
    if (!p) return;
    if (/^\[chunk[^\]]*\]$/.test(p)) {
      const nums = p.match(/\d+/g) || [];
      nums.forEach((n, j) => nodes.push(citePill(n, `${keyPrefix}-${i}-${j}`)));
      return;
    }
    const bold = p.match(/^\*\*([^*\n]+)\*\*$/);
    if (bold) {
      nodes.push(
        <strong key={`${keyPrefix}-${i}`} style={{ fontWeight: 700, color: "var(--text)" }}>
          {bold[1]}
        </strong>,
      );
      return;
    }
    nodes.push(<span key={`${keyPrefix}-${i}`}>{p}</span>);
  });
  return nodes;
}

/** Render answer text: markdown headings, bold, line breaks, and citation pills. */
export function renderBody(text: string): ReactNode {
  const lines = String(text || "").split(/\n/);
  return (
    <span>
      {lines.map((line, li) => {
        const header = line.match(/^\s*(#{1,6})\s+(.*)$/);
        if (header) {
          return (
            <div key={li} style={{ fontWeight: 700, fontSize: "15.5px", margin: li === 0 ? "0 0 2px" : "12px 0 2px" }}>
              {renderInline(header[2], `h${li}`)}
            </div>
          );
        }
        if (line.trim() === "") {
          return <div key={li} style={{ height: "6px" }} />;
        }
        return (
          <div key={li} style={{ margin: "2px 0" }}>
            {renderInline(line, `l${li}`)}
          </div>
        );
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
