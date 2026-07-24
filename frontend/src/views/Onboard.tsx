import type { RefObject } from "react";
import type { Theme } from "../lib/useTheme";
import { Logo, Stroke } from "../lib/icons";
import { ThemeToggle } from "../components/ThemeToggle";

export function Onboard({
  theme,
  onToggleTheme,
  nameInput,
  onName,
  onSubmit,
  onSkip,
  inputRef,
}: {
  theme: Theme;
  onToggleTheme: () => void;
  nameInput: string;
  onName: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onSkip: () => void;
  inputRef: RefObject<HTMLInputElement>;
}) {
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <div style={{ padding: "18px 28px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "9px", color: "var(--text)" }}>
          <Logo size={24} />
          <span style={{ fontWeight: 700, fontSize: "16px", letterSpacing: "-0.02em" }}>SentinelRAG</span>
        </div>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
        <div style={{ width: "100%", maxWidth: "440px", textAlign: "center", animation: "sr-pop .35s both" }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: "60px",
              height: "60px",
              borderRadius: "17px",
              background: "var(--surface)",
              border: "1px solid var(--border)",
              boxShadow: "var(--shadow)",
              marginBottom: "22px",
            }}
          >
            <Stroke d={["M16 21v-2a4 4 0 0 0-8 0v2"]} size={30} sw={1.7} style={{ stroke: "var(--accent)" }}>
              <circle cx={12} cy={8} r={4} stroke="var(--accent)" />
            </Stroke>
          </div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: "12px", letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--accent)", marginBottom: "12px" }}>
            One quick thing
          </div>
          <h1 style={{ fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: "38px", lineHeight: 1.05, letterSpacing: "-0.02em", margin: "0 0 10px" }}>
            What should we call you?
          </h1>
          <p style={{ fontSize: "15.5px", color: "var(--text-2)", margin: "0 0 28px", lineHeight: 1.5 }}>
            This is how SentinelRAG will greet you. Your role and department stay exactly as your account defines them.
          </p>
          <form onSubmit={onSubmit} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "18px", padding: "22px", boxShadow: "var(--shadow)", textAlign: "left" }}>
            <label style={{ display: "block", fontSize: "13px", fontWeight: 600, color: "var(--text-2)", marginBottom: "8px" }}>Preferred name</label>
            <input
              ref={inputRef}
              value={nameInput}
              onChange={(e) => onName(e.target.value)}
              placeholder="e.g. Maya"
              style={{
                width: "100%",
                fontFamily: "var(--font-sans)",
                fontSize: "16px",
                fontWeight: 500,
                color: "var(--text)",
                background: "var(--surface-2)",
                border: "1px solid var(--border-strong)",
                borderRadius: "13px",
                padding: "13px 15px",
                outline: "none",
                marginBottom: "8px",
              }}
            />
            <p style={{ fontSize: "12px", color: "var(--text-3)", margin: "0 0 18px" }}>You can change this anytime in settings.</p>
            <button
              type="submit"
              style={{
                width: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                fontSize: "15px",
                fontWeight: 600,
                color: "var(--accent-ink)",
                background: "var(--accent)",
                border: "none",
                borderRadius: "13px",
                padding: "14px",
                cursor: "pointer",
                boxShadow: "var(--shadow-sm)",
              }}
            >
              Continue to SentinelRAG
              <Stroke d={["M5 12h14M13 6l6 6-6 6"]} size={17} sw={2} />
            </button>
          </form>
          <button onClick={onSkip} style={{ marginTop: "16px", fontSize: "13.5px", fontWeight: 600, color: "var(--text-3)", background: "none", border: "none", cursor: "pointer" }}>
            Skip for now
          </button>
        </div>
      </div>
    </div>
  );
}
