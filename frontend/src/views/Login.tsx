import type { Theme } from "../lib/useTheme";
import { Logo } from "../lib/icons";
import { ThemeToggle } from "../components/ThemeToggle";

const inputStyle: React.CSSProperties = {
  width: "100%",
  fontFamily: "var(--font-sans)",
  fontSize: "15px",
  color: "var(--text)",
  background: "var(--surface-2)",
  border: "1px solid var(--border-strong)",
  borderRadius: "12px",
  padding: "12px 14px",
  outline: "none",
};

export function Login({
  theme,
  onToggleTheme,
  onBack,
  email,
  password,
  onEmail,
  onPassword,
  error,
  loggingIn,
  onSubmit,
}: {
  theme: Theme;
  onToggleTheme: () => void;
  onBack: () => void;
  email: string;
  password: string;
  onEmail: (v: string) => void;
  onPassword: (v: string) => void;
  error: string;
  loggingIn: boolean;
  onSubmit: (e: React.FormEvent) => void;
}) {
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <div style={{ padding: "18px 28px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <button onClick={onBack} style={{ display: "flex", alignItems: "center", gap: "9px", background: "none", border: "none", cursor: "pointer", color: "var(--text)" }}>
          <Logo size={24} />
          <span style={{ fontWeight: 700, fontSize: "16px", letterSpacing: "-0.02em" }}>SentinelRAG</span>
        </button>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
        <div style={{ width: "100%", maxWidth: "400px", animation: "sr-pop .35s both" }}>
          <div style={{ textAlign: "center", marginBottom: "28px" }}>
            <h1 style={{ fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: "30px", letterSpacing: "-0.02em", margin: "0 0 8px" }}>
              Sign in to SentinelRAG
            </h1>
            <p style={{ fontSize: "14.5px", color: "var(--text-2)", margin: 0 }}>Access is scoped to your role and department.</p>
          </div>
          <form onSubmit={onSubmit} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "20px", padding: "26px", boxShadow: "var(--shadow)" }}>
            <label style={{ display: "block", fontSize: "13px", fontWeight: 600, color: "var(--text-2)", marginBottom: "7px" }}>Username</label>
            <input
              value={email}
              onChange={(e) => onEmail(e.target.value)}
              type="text"
              autoCapitalize="none"
              autoCorrect="off"
              placeholder="hr-user-2"
              style={{ ...inputStyle, marginBottom: "16px" }}
            />
            <label style={{ display: "block", fontSize: "13px", fontWeight: 600, color: "var(--text-2)", marginBottom: "7px" }}>Password</label>
            <input
              value={password}
              onChange={(e) => onPassword(e.target.value)}
              type="password"
              placeholder="••••••••"
              style={{ ...inputStyle, marginBottom: "18px" }}
            />
            {error && (
              <div style={{ fontSize: "13px", color: "var(--danger-ink)", background: "var(--danger-soft)", borderRadius: "10px", padding: "9px 12px", marginBottom: "16px" }}>
                {error}
              </div>
            )}
            <button
              type="submit"
              disabled={loggingIn}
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
                borderRadius: "12px",
                padding: "13px",
                cursor: loggingIn ? "default" : "pointer",
                boxShadow: "var(--shadow-sm)",
              }}
            >
              {loggingIn ? "Signing in…" : "Sign in"}
            </button>
          </form>
          <p style={{ textAlign: "center", fontSize: "12.5px", color: "var(--text-3)", marginTop: "18px", lineHeight: 1.5 }}>
            Just exploring? Sign in as <b style={{ color: "var(--text-2)" }}>demo</b> (any password) to
            browse with sample data — no backend needed.
          </p>
        </div>
      </div>
    </div>
  );
}
