import { useEffect, useRef, useState } from "react";
import type { Theme } from "../lib/useTheme";
import { Logo, Stroke } from "../lib/icons";
import { renderBody } from "../lib/format";
import { ThemeToggle } from "../components/ThemeToggle";

interface HeroQA {
  q: string;
  a: string;
  sources: { chunk: number; label: string }[];
}

const HERO_QA: HeroQA[] = [
  {
    q: "What's our PTO carryover limit for 2026?",
    a: "Up to 5 unused days may be carried into the following year [chunk 1]; any balance above that is forfeited on January 31 [chunk 2].",
    sources: [
      { chunk: 1, label: "Employee_Handbook_2026.pdf · p.31" },
      { chunk: 2, label: "Employee_Handbook_2026.pdf · p.32" },
    ],
  },
  {
    q: "Summarize the Q4 revenue highlights.",
    a: "Q4 revenue reached $48.2M, up 14% year over year [chunk 1]. Gross margin expanded to 71%, driven by subscription mix [chunk 2].",
    sources: [
      { chunk: 1, label: "Q4_Financial_Report.pdf · p.4" },
      { chunk: 2, label: "Q4_Financial_Report.pdf · p.9" },
    ],
  },
  {
    q: "What are the Sev-1 incident escalation steps?",
    a: "The on-call engineer acknowledges within 5 minutes and opens a war room [chunk 1]. The incident commander notifies the security lead and legal if data exposure is suspected [chunk 2].",
    sources: [
      { chunk: 1, label: "Security_Incident_Playbook.pdf · p.7" },
      { chunk: 2, label: "Security_Incident_Playbook.pdf · p.8" },
    ],
  },
];

const FEATURES = [
  {
    title: "Grounded answers",
    desc: "Every reply is built only from retrieved document chunks, with inline [chunk N] citations you can open and verify.",
    d: ["M6 2h9l5 5v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Z", "M14 2v6h6", "M9 13h6M9 17h4"],
  },
  {
    title: "Role-based access",
    desc: "Retrieval is filtered by the asker's role and department. Users never see chunks they aren't cleared for.",
    d: ["M12 3 4 6v6c0 5 3.4 8.5 8 9.5 4.6-1 8-4.5 8-9.5V6l-8-3Z", "m9 12 2 2 4-4"],
  },
  {
    title: "Injection guardrails",
    desc: "Each query is screened for prompt injection, PII exfiltration and off-topic misuse before retrieval runs.",
    d: ["M12 2 4 5v6c0 5 3.4 8.5 8 9.5 4.6-1 8-4.5 8-9.5V5l-8-3Z", "M12 8v4M12 16h.01"],
  },
  {
    title: "Full audit trail",
    desc: "User, query, guardrail result and chunks used are written for every request — blocked or answered.",
    d: ["M8 2h8l4 4v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Z", "M9 12l2 2 4-4"],
  },
  {
    title: "Live document sync",
    desc: "Upload or remove a source and the index re-embeds so answers reflect the latest version instantly.",
    d: ["M3 12a9 9 0 0 1 15-6.7L21 8", "M21 3v5h-5", "M21 12a9 9 0 0 1-15 6.7L3 16", "M3 21v-5h5"],
  },
];

const STEPS = [
  { n: "1", title: "Ask", desc: "A user asks a question in plain language.", arrow: true },
  { n: "2", title: "Guardrail check", desc: "The query is screened for injection and misuse.", arrow: true },
  { n: "3", title: "Authorized retrieval", desc: "Only role-permitted chunks are pulled.", arrow: true },
  { n: "4", title: "Grounded answer", desc: "A cited answer is composed from sources.", arrow: true },
  { n: "5", title: "Audit log", desc: "The full request is recorded.", arrow: false },
];

const EXAMPLE_CHIPS = ["PTO carryover policy", "Sev-1 escalation steps", "Onboard a new engineer"];

export function Landing({
  theme,
  onToggleTheme,
  onSignIn,
}: {
  theme: Theme;
  onToggleTheme: () => void;
  onSignIn: () => void;
}) {
  const [typed, setTyped] = useState("");
  const [showAnswer, setShowAnswer] = useState(false);
  const [idx, setIdx] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const interval = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const clearAll = () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
      if (interval.current) clearInterval(interval.current);
    };
    clearAll();

    const q = HERO_QA[idx].q;
    setTyped("");
    setShowAnswer(false);
    let i = 0;
    interval.current = setInterval(() => {
      i += 1;
      setTyped(q.slice(0, i));
      if (i >= q.length) {
        if (interval.current) clearInterval(interval.current);
        timers.current.push(
          setTimeout(() => {
            setShowAnswer(true);
            timers.current.push(
              setTimeout(() => {
                setIdx((prev) => (prev + 1) % HERO_QA.length);
              }, 3600),
            );
          }, 400),
        );
      }
    }, 52);

    return clearAll;
  }, [idx]);

  const current = HERO_QA[idx];

  return (
    <div>
      {/* nav */}
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 40,
          backdropFilter: "blur(12px)",
          background: "color-mix(in srgb, var(--bg) 82%, transparent)",
          borderBottom: "1px solid var(--border)",
        }}
      >
        <div
          style={{
            maxWidth: "1120px",
            margin: "0 auto",
            padding: "14px 28px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "20px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <Logo size={28} />
            <span style={{ fontWeight: 700, fontSize: "17px", letterSpacing: "-0.02em" }}>SentinelRAG</span>
          </div>
          <nav style={{ display: "flex", alignItems: "center", gap: "26px", fontSize: "14px", color: "var(--text-2)" }}>
            <a href="#features" style={{ color: "var(--text-2)" }}>Features</a>
            <a href="#how" style={{ color: "var(--text-2)" }}>How it works</a>
            <a href="#security" style={{ color: "var(--text-2)" }}>Security</a>
          </nav>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            <button
              onClick={onSignIn}
              style={{ fontSize: "14px", fontWeight: 600, color: "var(--text-2)", background: "none", border: "none", cursor: "pointer", padding: "9px 12px" }}
            >
              Sign in
            </button>
            <button
              onClick={onSignIn}
              style={{
                fontSize: "14px",
                fontWeight: 600,
                color: "var(--accent-ink)",
                background: "var(--accent)",
                border: "none",
                borderRadius: "11px",
                padding: "10px 18px",
                cursor: "pointer",
                boxShadow: "var(--shadow-sm)",
              }}
            >
              Get started
            </button>
          </div>
        </div>
      </header>

      {/* hero */}
      <section style={{ position: "relative", maxWidth: "820px", margin: "0 auto", padding: "64px 28px 44px", textAlign: "center" }}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            padding: "6px 12px",
            borderRadius: "999px",
            background: "var(--surface)",
            border: "1px solid var(--border)",
            fontSize: "12.5px",
            fontWeight: 600,
            color: "var(--text-2)",
            marginBottom: "24px",
          }}
        >
          <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "var(--success)" }} />
          Secure internal knowledge AI
        </div>
        <h1
          style={{
            fontFamily: "var(--font-serif)",
            fontWeight: 500,
            fontSize: "66px",
            lineHeight: 1.0,
            letterSpacing: "-0.03em",
            margin: "0 0 18px",
            textWrap: "balance",
          }}
        >
          Type a question.
          <br />
          Get a <span style={{ fontStyle: "italic", color: "var(--accent)" }}>cited</span> answer.
        </h1>
        <p style={{ fontSize: "18px", lineHeight: 1.5, color: "var(--text-2)", maxWidth: "460px", margin: "0 auto 38px", textWrap: "pretty" }}>
          Grounded in your documents, access-checked to your role — nothing more, nothing you shouldn't see.
        </p>

        {/* self-typing composer */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            background: "var(--surface)",
            border: "1px solid var(--border-strong)",
            borderRadius: "18px",
            padding: "14px 14px 14px 20px",
            boxShadow: "var(--shadow)",
            textAlign: "left",
          }}
        >
          <Stroke d={["m21 21-4.3-4.3"]} size={19} sw={1.8} style={{ flexShrink: 0, stroke: "var(--text-3)" }}>
            <circle cx={11} cy={11} r={7} stroke="var(--text-3)" />
          </Stroke>
          <div style={{ flex: 1, minWidth: 0, fontFamily: "var(--font-mono)", fontSize: "15px", color: "var(--text)", whiteSpace: "nowrap", overflow: "hidden" }}>
            <span style={{ verticalAlign: "bottom" }}>{typed}</span>
            <span
              style={{
                display: "inline-block",
                width: "2px",
                height: "17px",
                background: "var(--accent)",
                verticalAlign: "bottom",
                marginLeft: "1px",
                animation: "sr-caret .9s step-end infinite",
              }}
            />
          </div>
          <button
            onClick={onSignIn}
            aria-label="Ask"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "40px",
              height: "40px",
              flexShrink: 0,
              borderRadius: "12px",
              border: "none",
              background: "var(--accent)",
              color: "var(--accent-ink)",
              cursor: "pointer",
            }}
          >
            <Stroke d={["M12 19V5M5 12l7-7 7 7"]} size={17} sw={2.2} />
          </button>
        </div>

        {/* rising answer */}
        <div style={{ marginTop: "22px", textAlign: "left", minHeight: "172px" }}>
          {showAnswer && (
            <div
              style={{
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: "20px",
                padding: "22px",
                boxShadow: "var(--shadow)",
                animation: "sr-fade .45s both",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "8px", fontSize: "12.5px", fontWeight: 600, color: "var(--text-2)" }}>
                  <Logo size={17} withGlyph={false} />
                  SentinelRAG
                </span>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    fontSize: "11px",
                    fontWeight: 600,
                    color: "var(--success-ink)",
                    background: "var(--success-soft)",
                    padding: "5px 10px",
                    borderRadius: "999px",
                  }}
                >
                  <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "var(--success)" }} />
                  Guardrail passed · retrieval scoped
                </span>
              </div>
              <div style={{ fontSize: "15px", lineHeight: 1.66, color: "var(--text)" }}>{renderBody(current.a)}</div>
              <div style={{ display: "flex", gap: "8px", marginTop: "16px", flexWrap: "wrap" }}>
                {current.sources.map((s) => (
                  <div
                    key={s.chunk}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      fontSize: "12px",
                      color: "var(--text-2)",
                      background: "var(--surface-2)",
                      border: "1px solid var(--border)",
                      borderRadius: "10px",
                      padding: "8px 11px",
                    }}
                  >
                    <span style={{ fontFamily: "var(--font-mono)", color: "var(--accent)" }}>{s.chunk}</span>
                    {s.label}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* example chips */}
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "9px", marginTop: "24px" }}>
          {EXAMPLE_CHIPS.map((c) => (
            <button
              key={c}
              onClick={onSignIn}
              style={{
                fontSize: "13px",
                color: "var(--text-2)",
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: "999px",
                padding: "9px 16px",
                cursor: "pointer",
              }}
            >
              {c}
            </button>
          ))}
        </div>
      </section>

      {/* stat strip */}
      <section style={{ maxWidth: "1120px", margin: "24px auto 0", padding: "0 28px" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3,1fr)",
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: "18px",
            overflow: "hidden",
            boxShadow: "var(--shadow-sm)",
          }}
        >
          {[
            { v: "0", l: "unauthorized leaks", br: true },
            { v: "<3s", l: "median response time", br: true },
            { v: ">95%", l: "injection catch rate", br: false },
          ].map((s) => (
            <div key={s.l} style={{ padding: "26px 28px", borderRight: s.br ? "1px solid var(--border)" : "none" }}>
              <div style={{ fontFamily: "var(--font-serif)", fontSize: "38px", fontWeight: 500, letterSpacing: "-0.02em" }}>{s.v}</div>
              <div style={{ fontSize: "13.5px", color: "var(--text-2)", marginTop: "2px" }}>{s.l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* features */}
      <section id="features" style={{ maxWidth: "1120px", margin: "0 auto", padding: "84px 28px 20px" }}>
        <div style={{ maxWidth: "620px", marginBottom: "40px" }}>
          <div style={{ fontSize: "13px", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--accent)", marginBottom: "12px" }}>
            What's inside
          </div>
          <h2 style={{ fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: "38px", lineHeight: 1.1, letterSpacing: "-0.02em", margin: 0 }}>
            Everything an internal AI needs to be safe.
          </h2>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "18px" }}>
          {FEATURES.map((f) => (
            <div key={f.title} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "18px", padding: "24px", boxShadow: "var(--shadow-sm)" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "42px",
                  height: "42px",
                  borderRadius: "12px",
                  background: "var(--accent-soft)",
                  color: "var(--accent)",
                  marginBottom: "16px",
                }}
              >
                <Stroke d={f.d} size={21} />
              </div>
              <div style={{ fontSize: "16px", fontWeight: 700, marginBottom: "7px", letterSpacing: "-0.01em" }}>{f.title}</div>
              <div style={{ fontSize: "14px", lineHeight: 1.55, color: "var(--text-2)" }}>{f.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* how it works */}
      <section id="how" style={{ maxWidth: "1120px", margin: "0 auto", padding: "70px 28px 20px" }}>
        <div style={{ maxWidth: "620px", marginBottom: "40px" }}>
          <div style={{ fontSize: "13px", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--accent)", marginBottom: "12px" }}>
            How it works
          </div>
          <h2 style={{ fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: "38px", lineHeight: 1.1, letterSpacing: "-0.02em", margin: 0 }}>
            Five steps from question to audited answer.
          </h2>
        </div>
        <div style={{ display: "flex", alignItems: "stretch", gap: 0, flexWrap: "wrap" }}>
          {STEPS.map((s) => (
            <div key={s.n} style={{ flex: 1, minWidth: "170px", display: "flex", alignItems: "stretch" }}>
              <div style={{ flex: 1, background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "16px", padding: "20px 18px", boxShadow: "var(--shadow-sm)" }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "30px",
                    height: "30px",
                    borderRadius: "9px",
                    background: "var(--surface-3)",
                    color: "var(--text)",
                    fontFamily: "var(--font-mono)",
                    fontSize: "13px",
                    fontWeight: 600,
                    marginBottom: "14px",
                  }}
                >
                  {s.n}
                </div>
                <div style={{ fontSize: "15px", fontWeight: 700, marginBottom: "6px", letterSpacing: "-0.01em" }}>{s.title}</div>
                <div style={{ fontSize: "13px", lineHeight: 1.5, color: "var(--text-2)" }}>{s.desc}</div>
              </div>
              {s.arrow && (
                <div style={{ display: "flex", alignItems: "center", padding: "0 6px", color: "var(--text-3)" }}>
                  <Stroke d={["M5 12h14", "m13 6 6 6-6 6"]} size={20} />
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* security CTA */}
      <section id="security" style={{ maxWidth: "1120px", margin: "80px auto 0", padding: "0 28px" }}>
        <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "24px", padding: "56px 48px", textAlign: "center", boxShadow: "var(--shadow)" }}>
          <h2
            style={{
              fontFamily: "var(--font-serif)",
              fontWeight: 500,
              fontSize: "40px",
              lineHeight: 1.08,
              letterSpacing: "-0.02em",
              margin: "0 auto 16px",
              maxWidth: "640px",
              textWrap: "balance",
            }}
          >
            Give your team a knowledge base that can't overshare.
          </h2>
          <p style={{ fontSize: "17px", color: "var(--text-2)", maxWidth: "520px", margin: "0 auto 28px", lineHeight: 1.55 }}>
            Role-based retrieval, prompt-injection screening, and a complete audit trail — built in, not bolted on.
          </p>
          <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
            <button
              onClick={onSignIn}
              style={{ fontSize: "15px", fontWeight: 600, color: "var(--accent-ink)", background: "var(--accent)", border: "none", borderRadius: "13px", padding: "14px 28px", cursor: "pointer", boxShadow: "var(--shadow)" }}
            >
              Get started
            </button>
            <button
              onClick={onSignIn}
              style={{ fontSize: "15px", fontWeight: 600, color: "var(--text)", background: "transparent", border: "1px solid var(--border-strong)", borderRadius: "13px", padding: "14px 28px", cursor: "pointer" }}
            >
              Sign in
            </button>
          </div>
        </div>
      </section>

      <footer
        style={{
          maxWidth: "1120px",
          margin: "40px auto 0",
          padding: "34px 28px",
          borderTop: "1px solid var(--border)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "9px", color: "var(--text-2)", fontSize: "14px" }}>
          <Logo size={20} withGlyph={false} />
          <span style={{ fontWeight: 700, color: "var(--text)" }}>SentinelRAG</span>
        </div>
        <div style={{ fontSize: "13px", color: "var(--text-3)" }}>Internal knowledge, grounded and gated. © 2026 Northwind.</div>
      </footer>
    </div>
  );
}
