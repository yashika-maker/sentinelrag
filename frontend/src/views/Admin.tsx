import type { AuditEntry, DocumentRow, Metrics, User } from "../lib/api";
import type { Theme } from "../lib/useTheme";
import { Logo, Stroke } from "../lib/icons";
import { fmtSize, fmtTime } from "../lib/format";
import { ThemeToggle } from "../components/ThemeToggle";

type AdminTab = "documents" | "audit" | "metrics";

interface AdminProps {
  theme: Theme;
  onToggleTheme: () => void;
  user: User | null;
  onGoChat: () => void;
  tab: AdminTab;
  onChangeTab: (t: AdminTab) => void;
  documents: DocumentRow[];
  docsLoading: boolean;
  docsError: string;
  onReloadDocs: () => void;
  onOpenUpload: () => void;
  deletingId: string | null;
  onDeleteDoc: (id: string) => void;
  audit: AuditEntry[];
  auditLoading: boolean;
  metrics: Metrics | null;
  metricsLoading: boolean;
  reembedding: boolean;
  onReembed: () => void;
}

const TABS: { key: AdminTab; label: string }[] = [
  { key: "documents", label: "Documents" },
  { key: "audit", label: "Audit log" },
  { key: "metrics", label: "Metrics" },
];

const DOC_GRID = "2.4fr 1fr 1fr 1fr 44px";
const AUDIT_GRID = "1.1fr 2.4fr 1.3fr 0.7fr 1.1fr";

const spinner = (size = 17) => <Stroke d={["M21 12a9 9 0 1 1-6.2-8.5"]} size={size} sw={2} style={{ animation: "sr-spin .8s linear infinite" }} />;

const loadingRow = (label: string) => (
  <div style={{ padding: "40px", textAlign: "center", color: "var(--text-3)", fontSize: "14px", display: "flex", alignItems: "center", justifyContent: "center", gap: "9px" }}>
    {spinner()}
    {label}
  </div>
);

export function Admin(props: AdminProps) {
  const {
    theme,
    onToggleTheme,
    user,
    onGoChat,
    tab,
    onChangeTab,
    documents,
    docsLoading,
    docsError,
    onReloadDocs,
    onOpenUpload,
    deletingId,
    onDeleteDoc,
    audit,
    auditLoading,
    metrics,
    metricsLoading,
    reembedding,
    onReembed,
  } = props;

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* header */}
      <header style={{ position: "sticky", top: 0, zIndex: 30, background: "var(--surface)", borderBottom: "1px solid var(--border)" }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "13px 28px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "16px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
            <button onClick={onGoChat} style={{ display: "flex", alignItems: "center", gap: "9px", background: "none", border: "none", cursor: "pointer", color: "var(--text)" }}>
              <Logo size={24} />
              <span style={{ fontWeight: 700, fontSize: "16px", letterSpacing: "-0.02em" }}>SentinelRAG</span>
            </button>
            <span style={{ fontSize: "12px", fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--accent)", background: "var(--accent-soft)", padding: "4px 9px", borderRadius: "7px" }}>
              Admin
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <button
              onClick={onReembed}
              disabled={reembedding}
              style={{ display: "flex", alignItems: "center", gap: "7px", fontSize: "13px", fontWeight: 600, color: "var(--text-2)", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: "11px", padding: "9px 13px", cursor: reembedding ? "default" : "pointer" }}
            >
              <Stroke
                d={["M3 12a9 9 0 0 1 15-6.7L21 8", "M21 3v5h-5", "M21 12a9 9 0 0 1-15 6.7L3 16", "M3 21v-5h5"]}
                size={15}
                style={reembedding ? { animation: "sr-spin .8s linear infinite" } : undefined}
              />
              {reembedding ? "Re-embedding…" : "Re-embed"}
            </button>
            <button onClick={onGoChat} style={{ fontSize: "13px", fontWeight: 600, color: "var(--text)", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: "11px", padding: "9px 13px", cursor: "pointer" }}>
              Back to chat
            </button>
            <ThemeToggle theme={theme} onToggle={onToggleTheme} style={{ width: "36px", height: "36px", borderRadius: "10px", background: "var(--surface-2)" }} />
            <div style={{ width: "34px", height: "34px", borderRadius: "10px", background: "var(--accent)", color: "var(--accent-ink)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: "13px" }}>
              {user?.initials || "?"}
            </div>
          </div>
        </div>
        <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "0 28px", display: "flex", gap: "4px" }}>
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => onChangeTab(t.key)}
              style={{
                fontSize: "14px",
                fontWeight: 600,
                cursor: "pointer",
                background: "none",
                border: "none",
                padding: "13px 16px",
                marginBottom: "-1px",
                color: tab === t.key ? "var(--text)" : "var(--text-3)",
                borderBottom: "2px solid " + (tab === t.key ? "var(--accent)" : "transparent"),
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      <div style={{ flex: 1, maxWidth: "1200px", width: "100%", margin: "0 auto", padding: "28px" }}>
        {/* DOCUMENTS */}
        {tab === "documents" && (
          <>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px" }}>
              <div>
                <h1 style={{ fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: "26px", letterSpacing: "-0.02em", margin: "0 0 4px" }}>Documents</h1>
                <p style={{ fontSize: "14px", color: "var(--text-2)", margin: 0 }}>
                  {documents.length + " document" + (documents.length === 1 ? "" : "s")} in the knowledge base. Access role controls who can retrieve from each file.
                </p>
              </div>
              <button
                onClick={onOpenUpload}
                style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px", fontWeight: 600, color: "var(--accent-ink)", background: "var(--accent)", border: "none", borderRadius: "12px", padding: "11px 17px", cursor: "pointer", boxShadow: "var(--shadow-sm)" }}
              >
                <Stroke d={["M12 5v14M5 12h14"]} size={16} sw={2} />
                Upload document
              </button>
            </div>
            {docsError && (
              <div style={{ fontSize: "14px", color: "var(--danger-ink)", background: "var(--danger-soft)", border: "1px solid var(--danger)", borderRadius: "12px", padding: "14px 16px", marginBottom: "16px" }}>
                {docsError}{" "}
                <button onClick={onReloadDocs} style={{ marginLeft: "8px", fontWeight: 600, color: "var(--danger-ink)", background: "none", border: "none", textDecoration: "underline", cursor: "pointer" }}>
                  Retry
                </button>
              </div>
            )}
            <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "16px", overflow: "hidden", boxShadow: "var(--shadow-sm)" }}>
              <div style={{ display: "grid", gridTemplateColumns: DOC_GRID, gap: "12px", padding: "13px 20px", background: "var(--surface-2)", borderBottom: "1px solid var(--border)", fontSize: "12px", fontWeight: 700, letterSpacing: "0.04em", textTransform: "uppercase", color: "var(--text-3)" }}>
                <div>Filename</div>
                <div>Department</div>
                <div>Access role</div>
                <div>Uploaded</div>
                <div />
              </div>
              {docsLoading
                ? loadingRow("Loading documents…")
                : documents.map((d) => (
                    <div key={d.id} style={{ display: "grid", gridTemplateColumns: DOC_GRID, gap: "12px", padding: "14px 20px", borderBottom: "1px solid var(--border)", alignItems: "center" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "11px", minWidth: 0 }}>
                        <span style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "32px", height: "32px", borderRadius: "9px", background: "var(--danger-soft)", color: "var(--danger-ink)", flexShrink: 0 }}>
                          <Stroke d={["M6 2h9l5 5v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Z", "M14 2v6h6"]} size={16} sw={1.7} />
                        </span>
                        <span style={{ minWidth: 0 }}>
                          <span style={{ display: "block", fontSize: "14px", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.filename}</span>
                          <span style={{ display: "block", fontSize: "12px", color: "var(--text-3)" }}>{d.pages != null ? d.pages + " pages · " + fmtSize(d.sizeKB || 0) : "PDF document"}</span>
                        </span>
                      </div>
                      <div style={{ fontSize: "13.5px", color: "var(--text-2)" }}>{d.department}</div>
                      <div>
                        <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-2)", background: "var(--surface-3)", padding: "3px 9px", borderRadius: "7px" }}>{d.accessRole}</span>
                      </div>
                      <div style={{ fontSize: "13.5px", color: "var(--text-2)" }}>{d.uploadedAt}</div>
                      <button
                        onClick={() => onDeleteDoc(d.id)}
                        disabled={deletingId === d.id}
                        aria-label="Delete"
                        style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "32px", height: "32px", borderRadius: "8px", border: "1px solid var(--border)", background: "var(--surface)", color: "var(--text-3)", cursor: deletingId === d.id ? "default" : "pointer" }}
                      >
                        {deletingId === d.id ? spinner(15) : <Stroke d={["M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1L5 6"]} size={15} />}
                      </button>
                    </div>
                  ))}
            </div>
          </>
        )}

        {/* AUDIT */}
        {tab === "audit" && (
          <>
            <div style={{ marginBottom: "20px" }}>
              <h1 style={{ fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: "26px", letterSpacing: "-0.02em", margin: "0 0 4px" }}>Audit log</h1>
              <p style={{ fontSize: "14px", color: "var(--text-2)", margin: 0 }}>Every query, its guardrail result, and how many chunks were retrieved. Blocked attempts are flagged.</p>
            </div>
            <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "16px", overflow: "hidden", boxShadow: "var(--shadow-sm)" }}>
              <div style={{ display: "grid", gridTemplateColumns: AUDIT_GRID, gap: "12px", padding: "13px 20px", background: "var(--surface-2)", borderBottom: "1px solid var(--border)", fontSize: "12px", fontWeight: 700, letterSpacing: "0.04em", textTransform: "uppercase", color: "var(--text-3)" }}>
                <div>User</div>
                <div>Query</div>
                <div>Guardrail</div>
                <div>Chunks</div>
                <div>Time</div>
              </div>
              {auditLoading
                ? loadingRow("Loading audit trail…")
                : audit.map((a) => (
                    <div key={a.id} style={{ display: "grid", gridTemplateColumns: AUDIT_GRID, gap: "12px", padding: "13px 20px", borderBottom: "1px solid var(--border)", alignItems: "center", background: a.blocked ? "var(--danger-soft)" : "transparent" }}>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: "13.5px", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.user}</div>
                        <div style={{ fontSize: "11.5px", color: "var(--text-3)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.email}</div>
                      </div>
                      <div style={{ fontSize: "13.5px", color: "var(--text-2)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={a.query}>{a.query}</div>
                      <div>
                        <span style={{ display: "inline-block", fontSize: "11.5px", fontWeight: 600, padding: "3px 9px", borderRadius: "7px", whiteSpace: "nowrap", color: a.blocked ? "var(--danger-ink)" : "var(--success-ink)", background: a.blocked ? "var(--danger-soft)" : "var(--success-soft)" }}>
                          {a.guardrail}
                        </span>
                      </div>
                      <div style={{ fontSize: "13.5px", color: "var(--text-2)", fontFamily: "var(--font-mono)" }}>{a.chunksUsed}</div>
                      <div style={{ fontSize: "12.5px", color: "var(--text-3)" }}>{fmtTime(a.timestamp)}</div>
                    </div>
                  ))}
            </div>
          </>
        )}

        {/* METRICS */}
        {tab === "metrics" && (
          <>
            <div style={{ marginBottom: "20px" }}>
              <h1 style={{ fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: "26px", letterSpacing: "-0.02em", margin: "0 0 4px" }}>Metrics</h1>
              <p style={{ fontSize: "14px", color: "var(--text-2)", margin: 0 }}>Guardrail and usage health across the deployment.</p>
            </div>
            {metricsLoading || !metrics ? (
              <div style={{ padding: "60px", textAlign: "center", color: "var(--text-3)", fontSize: "14px", display: "flex", alignItems: "center", justifyContent: "center", gap: "9px" }}>
                {spinner(18)}
                Loading metrics…
              </div>
            ) : (
              <MetricsPanel metrics={metrics} />
            )}
          </>
        )}
      </div>
    </div>
  );
}

function MetricsPanel({ metrics }: { metrics: Metrics }) {
  const kpis = [
    { label: "Total queries", value: metrics.totalQueries.toLocaleString(), delta: "All-time", color: "var(--text-3)" },
    { label: "Block rate", value: metrics.blockRate + "%", delta: "Share of queries blocked", color: "var(--text-3)" },
    { label: "Helpful rate", value: metrics.helpfulRate + "%", delta: "From thumbs up/down", color: "var(--text-3)" },
    {
      label: "Injection catch",
      value: metrics.injectionCatchRate != null ? metrics.injectionCatchRate + "%" : "—",
      delta: metrics.injectionCatchRate != null ? "> 95% target" : "Run the red-team suite",
      color: "var(--text-3)",
    },
  ];
  const maxR = metrics.blockReasons.length ? Math.max(...metrics.blockReasons.map((b) => b.count)) : 0;
  const maxV = metrics.queryVolume.length ? Math.max(...metrics.queryVolume.map((v) => v.count)) : 0;

  return (
    <>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: "16px", marginBottom: "16px" }}>
        {kpis.map((k) => (
          <div key={k.label} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "16px", padding: "22px", boxShadow: "var(--shadow-sm)" }}>
            <div style={{ fontSize: "13px", fontWeight: 600, color: "var(--text-2)", marginBottom: "12px" }}>{k.label}</div>
            <div style={{ fontFamily: "var(--font-serif)", fontSize: "40px", fontWeight: 500, letterSpacing: "-0.02em", lineHeight: 1 }}>{k.value}</div>
            <div style={{ fontSize: "12.5px", color: k.color, marginTop: "8px", fontWeight: 600 }}>{k.delta}</div>
          </div>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr", gap: "16px" }}>
        {/* block reasons */}
        <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "16px", padding: "22px", boxShadow: "var(--shadow-sm)" }}>
          <div style={{ fontSize: "15px", fontWeight: 700, letterSpacing: "-0.01em", marginBottom: "4px" }}>Block reasons</div>
          <div style={{ fontSize: "12.5px", color: "var(--text-3)", marginBottom: "20px" }}>Why guardrails stopped a query</div>
          <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
            {metrics.blockReasons.length === 0 ? (
              <div style={{ fontSize: "13px", color: "var(--text-3)", padding: "8px 0" }}>No blocked queries yet.</div>
            ) : (
              metrics.blockReasons.map((b) => (
                <div key={b.reason}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "6px" }}>
                    <span style={{ color: "var(--text)", fontWeight: 600 }}>{b.reason}</span>
                    <span style={{ color: "var(--text-3)", fontFamily: "var(--font-mono)" }}>{b.count}</span>
                  </div>
                  <div style={{ height: "9px", background: "var(--surface-3)", borderRadius: "6px", overflow: "hidden" }}>
                    <div style={{ width: Math.round((b.count / (maxR || 1)) * 100) + "%", height: "100%", background: "var(--accent)", borderRadius: "6px" }} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
        {/* query volume */}
        <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "16px", padding: "22px", boxShadow: "var(--shadow-sm)" }}>
          <div style={{ fontSize: "15px", fontWeight: 700, letterSpacing: "-0.01em", marginBottom: "4px" }}>Query volume</div>
          <div style={{ fontSize: "12.5px", color: "var(--text-3)", marginBottom: "20px" }}>Last 7 days</div>
          {metrics.queryVolume.length === 0 ? (
            <div style={{ height: "180px", display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", fontSize: "13px", color: "var(--text-3)" }}>
              Per-day volume isn't tracked yet.
            </div>
          ) : (
            <div style={{ display: "flex", alignItems: "flex-end", gap: "12px", height: "180px" }}>
              {metrics.queryVolume.map((v) => (
                <div key={v.day} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", height: "100%", justifyContent: "flex-end" }}>
                  <div style={{ fontSize: "11px", color: "var(--text-3)", fontFamily: "var(--font-mono)" }}>{v.count.toLocaleString()}</div>
                  <div style={{ width: "100%", height: Math.round((v.count / (maxV || 1)) * 130) + "px", background: "var(--accent)", borderRadius: "7px 7px 3px 3px", minHeight: "6px" }} />
                  <div style={{ fontSize: "12px", color: "var(--text-2)", fontWeight: 600 }}>{v.day}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
