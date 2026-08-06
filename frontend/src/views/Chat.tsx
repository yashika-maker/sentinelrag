import { useEffect, type RefObject } from "react";
import type { User } from "../lib/api";
import type { ChatMessage, Conversation } from "../lib/types";
import type { Theme } from "../lib/useTheme";
import { Logo, Stroke } from "../lib/icons";
import { renderBody } from "../lib/format";
import { ThemeToggle } from "../components/ThemeToggle";

// Icons cycled through for the dynamically generated suggestion cards.
const SUGGESTION_ICONS: string[][] = [
  ["M3 3v18h18", "m7 14 3-3 3 3 5-6"],
  ["M12 2 4 5v6c0 5 3.4 8.5 8 9.5 4.6-1 8-4.5 8-9.5V5l-8-3Z", "M9 12l2 2 4-4"],
  ["m18 16 4-4-4-4", "m6 8-4 4 4 4", "m14.5 4-5 16"],
  ["M16 21v-2a4 4 0 0 0-8 0v2", "M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"],
];

// Shown only if no documents are accessible yet (so the screen is never blank).
const DEFAULT_SUGGESTIONS = [
  "What documents can I ask about?",
  "Give me an overview of the available documents.",
  "Summarize the most recent document.",
  "What topics are covered in the knowledge base?",
];

interface ChatProps {
  theme: Theme;
  onToggleTheme: () => void;
  user: User | null;
  isAdmin: boolean;
  displayName: string;
  conversations: Conversation[];
  activeConvId: string | null;
  activeConv: Conversation;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
  onGoLanding: () => void;
  onGoAdmin: () => void;
  onSignOut: () => void;
  input: string;
  onInput: (v: string) => void;
  onComposerKey: (e: React.KeyboardEvent) => void;
  onSend: () => void;
  sending: boolean;
  onExample: (text: string) => void;
  suggestions: string[];
  feedback: Record<string, "up" | "down">;
  sourcesOpen: Record<string, boolean>;
  onToggleSources: (id: string) => void;
  onFeedback: (messageId: string, rating: "up" | "down") => void;
  msgRef: RefObject<HTMLDivElement>;
  inputRef: RefObject<HTMLTextAreaElement>;
}

function greetingText(displayName: string, user: User | null): string {
  const hour = new Date().getHours();
  const name = displayName || (user?.name ? user.name.split(" ")[0] : "");
  const base = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  return base + (name ? ", " + name : "");
}

function AssistantMessage({
  m,
  feedback,
  sourcesOpen,
  onToggleSources,
  onFeedback,
}: {
  m: ChatMessage;
  feedback: Record<string, "up" | "down">;
  sourcesOpen: Record<string, boolean>;
  onToggleSources: (id: string) => void;
  onFeedback: (messageId: string, rating: "up" | "down") => void;
}) {
  const isThinking = !!m.thinking;
  const isBlocked = !!m.blocked && !isThinking;
  const showAnswer = !isThinking && !isBlocked;

  // Group retrieved chunks by document so the panel shows distinct files
  // (with their pages), not one row per chunk.
  const sourceMap = new Map<string, number[]>();
  if (showAnswer) {
    for (const s of m.sources || []) {
      const pages = sourceMap.get(s.document) || [];
      if (s.page != null && !pages.includes(s.page)) pages.push(s.page);
      sourceMap.set(s.document, pages);
    }
  }
  const uniqueSources = Array.from(sourceMap.entries()).map(([document, pages]) => ({
    document,
    pages: pages.sort((a, b) => a - b),
  }));
  const hasSources = uniqueSources.length > 0;
  const open = !!sourcesOpen[m.id];
  const fbKey = m.messageId || m.id;
  const fb = feedback[fbKey];

  const fbBtn = (active: boolean, kind: "up" | "down"): React.CSSProperties => ({
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "32px",
    height: "32px",
    borderRadius: "9px",
    cursor: "pointer",
    border: "1px solid " + (active ? (kind === "up" ? "var(--success)" : "var(--danger)") : "var(--border)"),
    background: active ? (kind === "up" ? "var(--success-soft)" : "var(--danger-soft)") : "var(--surface)",
    color: active ? (kind === "up" ? "var(--success-ink)" : "var(--danger-ink)") : "var(--text-3)",
  });

  return (
    <div style={{ display: "flex", gap: "13px" }}>
      <div
        style={{
          width: "30px",
          height: "30px",
          flexShrink: 0,
          borderRadius: "9px",
          background: "var(--surface)",
          border: "1px solid var(--border)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Logo size={18} />
      </div>
      <div style={{ flex: 1, minWidth: 0, paddingTop: "3px" }}>
        {isThinking && (
          <div style={{ display: "flex", alignItems: "center", gap: "9px", color: "var(--text-2)", fontSize: "14px" }}>
            <span style={{ display: "inline-flex", gap: "4px" }}>
              <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "var(--text-3)", animation: "sr-blink 1.2s infinite" }} />
              <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "var(--text-3)", animation: "sr-blink 1.2s infinite .2s" }} />
              <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "var(--text-3)", animation: "sr-blink 1.2s infinite .4s" }} />
            </span>
            {m.thinkingLabel2 ? "Retrieving authorized sources…" : "Checking guardrails…"}
          </div>
        )}

        {isBlocked && (
          <div style={{ border: "1px solid var(--danger)", background: "var(--danger-soft)", borderRadius: "14px", padding: "14px 16px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", fontWeight: 700, color: "var(--danger-ink)", marginBottom: "7px" }}>
              <Stroke d={["M12 9v4M12 17h.01", "M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"]} size={16} sw={2} />
              {m.guardrail}
            </div>
            <div style={{ fontSize: "14.5px", lineHeight: 1.6, color: "var(--text)" }}>{m.text}</div>
          </div>
        )}

        {showAnswer && (
          <>
            <div style={{ fontSize: "15px", lineHeight: 1.68, color: "var(--text)" }}>{renderBody(m.text)}</div>
            {hasSources && (
              <div style={{ marginTop: "14px" }}>
                <button
                  onClick={() => onToggleSources(m.id)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    fontSize: "13px",
                    fontWeight: 600,
                    color: "var(--text-2)",
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    borderRadius: "11px",
                    padding: "9px 13px",
                    cursor: "pointer",
                  }}
                >
                  <Stroke d={["M6 2h9l5 5v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Z", "M14 2v6h6"]} size={15} />
                  {uniqueSources.length + " source" + (uniqueSources.length === 1 ? "" : "s")}
                  <Stroke d={["m6 9 6 6 6-6"]} size={14} sw={2} style={{ transition: "transform .2s", transform: open ? "rotate(180deg)" : "none" }} />
                </button>
                {open && (
                  <div style={{ marginTop: "8px", display: "flex", flexDirection: "column", gap: "6px", animation: "sr-fade .2s both" }}>
                    {uniqueSources.map((s, idx) => (
                      <div key={s.document} style={{ display: "flex", alignItems: "center", gap: "11px", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "11px", padding: "10px 13px" }}>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            minWidth: "22px",
                            height: "22px",
                            fontFamily: "var(--font-mono)",
                            fontSize: "11px",
                            fontWeight: 600,
                            color: "var(--accent)",
                            background: "var(--accent-soft)",
                            borderRadius: "7px",
                            flexShrink: 0,
                          }}
                        >
                          {idx + 1}
                        </span>
                        <span style={{ fontSize: "13.5px", fontWeight: 600, color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.document}</span>
                        {s.pages.length > 0 && (
                          <span style={{ fontSize: "12.5px", color: "var(--text-3)", marginLeft: "auto", flexShrink: 0 }}>
                            {s.pages.length === 1 ? "page " + s.pages[0] : "pages " + s.pages.join(", ")}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
            {m.done && !m.error && (
              <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "12px" }}>
                <button onClick={() => onFeedback(fbKey, "up")} aria-label="Helpful" style={fbBtn(fb === "up", "up")}>
                  <Stroke d={["M7 10v11M2 11v9a1 1 0 0 0 1 1h3V10H3a1 1 0 0 0-1 1Z", "M7 10 11 3a2 2 0 0 1 2 2v4h5.5a2 2 0 0 1 2 2.3l-1.3 7a2 2 0 0 1-2 1.7H7"]} size={16} sw={1.7} />
                </button>
                <button onClick={() => onFeedback(fbKey, "down")} aria-label="Not helpful" style={fbBtn(fb === "down", "down")}>
                  <Stroke d={["M17 14V3M22 13V4a1 1 0 0 0-1-1h-3v11h3a1 1 0 0 0 1-1Z", "M17 14 13 21a2 2 0 0 1-2-2v-4H5.5a2 2 0 0 1-2-2.3l1.3-7A2 2 0 0 1 6.8 3H17"]} size={16} sw={1.7} />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export function Chat(props: ChatProps) {
  const {
    theme,
    onToggleTheme,
    user,
    isAdmin,
    displayName,
    conversations,
    activeConvId,
    activeConv,
    onSelectConversation,
    onNewConversation,
    onGoLanding,
    onGoAdmin,
    onSignOut,
    input,
    onInput,
    onComposerKey,
    onSend,
    sending,
    onExample,
    suggestions,
    feedback,
    sourcesOpen,
    onToggleSources,
    onFeedback,
    msgRef,
    inputRef,
  } = props;

  // auto-resize textarea
  useEffect(() => {
    const t = inputRef.current;
    if (t) {
      t.style.height = "auto";
      t.style.height = Math.min(t.scrollHeight, 180) + "px";
    }
  }, [input, inputRef]);

  const messages = activeConv.messages || [];
  const hasMessages = messages.length > 0;
  const sendDisabled = sending || !input.trim();
  const exampleList = (suggestions && suggestions.length ? suggestions : DEFAULT_SUGGESTIONS).slice(0, 4);

  return (
    <div style={{ height: "100vh", display: "flex", overflow: "hidden" }}>
      {/* sidebar */}
      <aside style={{ width: "288px", flexShrink: 0, background: "var(--surface-2)", borderRight: "1px solid var(--border)", display: "flex", flexDirection: "column" }}>
        <div style={{ padding: "16px 16px 12px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <button onClick={onGoLanding} style={{ display: "flex", alignItems: "center", gap: "8px", background: "none", border: "none", cursor: "pointer", color: "var(--text)" }}>
            <Logo size={22} />
            <span style={{ fontWeight: 700, fontSize: "15.5px", letterSpacing: "-0.02em" }}>SentinelRAG</span>
          </button>
          <ThemeToggle theme={theme} onToggle={onToggleTheme} style={{ width: "32px", height: "32px", borderRadius: "9px" }} />
        </div>
        <div style={{ padding: "4px 16px 12px" }}>
          <button
            onClick={onNewConversation}
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              fontSize: "14px",
              fontWeight: 600,
              color: "var(--text)",
              background: "var(--surface)",
              border: "1px solid var(--border-strong)",
              borderRadius: "12px",
              padding: "11px 14px",
              cursor: "pointer",
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <Stroke d={["M12 5v14M5 12h14"]} size={17} sw={2} />
            New chat
          </button>
        </div>
        {isAdmin && (
          <div style={{ padding: "0 16px 10px" }}>
            <button
              onClick={onGoAdmin}
              style={{
                width: "100%",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                fontSize: "13.5px",
                fontWeight: 600,
                color: "var(--text-2)",
                background: "none",
                border: "1px solid var(--border)",
                borderRadius: "12px",
                padding: "10px 14px",
                cursor: "pointer",
              }}
            >
              <Stroke d={["M12 3 4 6v6c0 5 3.4 8.5 8 9.5 4.6-1 8-4.5 8-9.5V6l-8-3Z"]} size={16} />
              Admin panel
            </button>
          </div>
        )}
        <div style={{ padding: "14px 22px 6px", fontSize: "11px", fontWeight: 700, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--text-3)" }}>Recent</div>
        <div className="sr-scroll" style={{ flex: 1, overflowY: "auto", padding: "0 10px 10px" }}>
          {conversations.map((c) => {
            const activeItem = c.id === activeConvId;
            return (
              <button
                key={c.id}
                onClick={() => onSelectConversation(c.id)}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  gap: "9px",
                  textAlign: "left",
                  fontSize: "13.5px",
                  fontWeight: activeItem ? 600 : 500,
                  color: activeItem ? "var(--text)" : "var(--text-2)",
                  background: activeItem ? "var(--surface)" : "transparent",
                  border: activeItem ? "1px solid var(--border)" : "1px solid transparent",
                  borderRadius: "11px",
                  padding: "10px 12px",
                  cursor: "pointer",
                  marginBottom: "2px",
                }}
              >
                <Stroke d={["M21 11.5a8.5 8.5 0 0 1-12.5 7.5L3 21l2-5.5A8.5 8.5 0 1 1 21 11.5Z"]} size={15} sw={1.7} style={{ flexShrink: 0, opacity: 0.7 }} />
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.title}</span>
              </button>
            );
          })}
        </div>
        {/* profile */}
        <div style={{ borderTop: "1px solid var(--border)", padding: "14px 16px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "11px", marginBottom: "10px" }}>
            <div
              style={{
                width: "38px",
                height: "38px",
                flexShrink: 0,
                borderRadius: "11px",
                background: "var(--accent)",
                color: "var(--accent-ink)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 700,
                fontSize: "14px",
              }}
            >
              {user?.initials || "?"}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: "14px", fontWeight: 700, letterSpacing: "-0.01em", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user?.name || "—"}</div>
              <div style={{ display: "flex", gap: "5px", marginTop: "3px" }}>
                <span style={{ fontSize: "10.5px", fontWeight: 600, color: "var(--accent)", background: "var(--accent-soft)", padding: "2px 7px", borderRadius: "6px" }}>{user?.role || ""}</span>
                <span style={{ fontSize: "10.5px", fontWeight: 600, color: "var(--text-2)", background: "var(--surface-3)", padding: "2px 7px", borderRadius: "6px" }}>{user?.department || ""}</span>
              </div>
            </div>
          </div>
          <button
            onClick={onSignOut}
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "7px",
              fontSize: "13px",
              fontWeight: 600,
              color: "var(--text-2)",
              background: "none",
              border: "1px solid var(--border)",
              borderRadius: "10px",
              padding: "9px",
              cursor: "pointer",
            }}
          >
            <Stroke d={["M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4", "m16 17 5-5-5-5", "M21 12H9"]} size={15} />
            Sign out
          </button>
        </div>
      </aside>

      {/* main */}
      <main style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0, background: "var(--bg)" }}>
        <div ref={msgRef} className="sr-scroll" style={{ flex: 1, overflowY: "auto" }}>
          {hasMessages ? (
            <div style={{ maxWidth: "760px", margin: "0 auto", padding: "32px 28px 8px" }}>
              {messages.map((m) => (
                <div key={m.id} style={{ marginBottom: "26px", animation: "sr-fade .3s both" }}>
                  {m.role === "user" ? (
                    <div style={{ display: "flex", justifyContent: "flex-end" }}>
                      <div style={{ background: "var(--accent)", color: "var(--accent-ink)", fontSize: "15px", lineHeight: 1.5, padding: "11px 16px", borderRadius: "18px 18px 5px 18px", maxWidth: "78%" }}>
                        {m.text}
                      </div>
                    </div>
                  ) : (
                    <AssistantMessage m={m} feedback={feedback} sourcesOpen={sourcesOpen} onToggleSources={onToggleSources} onFeedback={onFeedback} />
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div style={{ maxWidth: "640px", margin: "0 auto", padding: "96px 28px 40px", textAlign: "center" }}>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "64px",
                  height: "64px",
                  borderRadius: "18px",
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  boxShadow: "var(--shadow)",
                  marginBottom: "22px",
                }}
              >
                <Logo size={34} />
              </div>
              <h2 style={{ fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: "30px", letterSpacing: "-0.02em", margin: "0 0 8px" }}>
                {greetingText(displayName, user)}
              </h2>
              <p style={{ fontSize: "15.5px", color: "var(--text-2)", margin: "0 0 30px" }}>
                Ask anything about your company's documents. Answers are grounded, cited, and access-checked.
              </p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", textAlign: "left" }}>
                {exampleList.map((text, i) => (
                  <button
                    key={text}
                    onClick={() => onExample(text)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "11px",
                      fontSize: "14px",
                      color: "var(--text)",
                      background: "var(--surface)",
                      border: "1px solid var(--border)",
                      borderRadius: "14px",
                      padding: "15px 16px",
                      cursor: "pointer",
                      textAlign: "left",
                      boxShadow: "var(--shadow-sm)",
                    }}
                  >
                    <span style={{ color: "var(--accent)", flexShrink: 0, display: "flex" }}>
                      <Stroke d={SUGGESTION_ICONS[i % SUGGESTION_ICONS.length]} size={17} />
                    </span>
                    {text}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* composer */}
        <div style={{ borderTop: "1px solid var(--border)", background: "var(--bg)", padding: "16px 28px 22px" }}>
          <div style={{ maxWidth: "760px", margin: "0 auto" }}>
            <div style={{ display: "flex", alignItems: "flex-end", gap: "10px", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "20px", padding: "8px 8px 8px 18px", boxShadow: "var(--shadow)" }}>
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => onInput(e.target.value)}
                onKeyDown={onComposerKey}
                rows={1}
                placeholder="Ask a question about your documents…"
                className="sr-scroll"
                style={{
                  flex: 1,
                  resize: "none",
                  border: "none",
                  outline: "none",
                  background: "transparent",
                  color: "var(--text)",
                  fontFamily: "var(--font-sans)",
                  fontSize: "15.5px",
                  lineHeight: 1.5,
                  maxHeight: "180px",
                  padding: "8px 0",
                }}
              />
              <button
                onClick={onSend}
                disabled={sendDisabled}
                aria-label="Send"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "38px",
                  height: "38px",
                  flexShrink: 0,
                  borderRadius: "12px",
                  border: "none",
                  cursor: sendDisabled ? "default" : "pointer",
                  background: sendDisabled ? "var(--surface-3)" : "var(--accent)",
                  color: sendDisabled ? "var(--text-3)" : "var(--accent-ink)",
                  boxShadow: sendDisabled ? "none" : "var(--shadow-sm)",
                  transition: "background .15s",
                }}
              >
                {sending ? (
                  <Stroke d={["M21 12a9 9 0 1 1-6.2-8.5"]} size={18} sw={2} style={{ animation: "sr-spin .8s linear infinite" }} />
                ) : (
                  <Stroke d={["M12 19V5M5 12l7-7 7 7"]} size={18} sw={2.2} />
                )}
              </button>
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "7px", marginTop: "11px", fontSize: "12px", color: "var(--text-3)" }}>
              <Stroke d={["M12 3 4 6v6c0 5 3.4 8.5 8 9.5 4.6-1 8-4.5 8-9.5V6l-8-3Z"]} size={13} />
              Guardrails on · retrieval scoped to your role · every query is logged
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
