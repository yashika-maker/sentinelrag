# SentinelRAG — Frontend

Secure internal knowledge AI: a RAG chat where answers are grounded in company
documents, retrieval is gated by the user's role, prompt-injection guardrails
screen every query, and every query is written to an audit trail.

Built with **Vite + React + TypeScript**. Recreated pixel-for-pixel from the
Claude Design handoff (`../project/SentinelRAG.dc.html`).

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # typecheck + production build
```

## Screens

- **Landing** — self-typing hero cycling three cited Q&A, stat strip, features,
  how-it-works flow, security CTA.
- **Login** — email + password (demo: any password; sign in as
  `maya.chen@northwind.example` for the admin panel).
- **Onboarding** — "What should we call you?" step shown after every sign-in.
- **Chat** — sidebar history + profile (role/department tags, sign out), empty
  state with example questions, streaming answers, inline `[chunk N]` citations,
  expandable Sources (document + page), thumbs up/down feedback.
- **Admin** (role-gated) — Documents table + upload modal + delete, Audit log
  (blocked rows flagged), Metrics (KPIs + block-reason and query-volume charts),
  re-embed.

A persisted dark/light toggle sits on every screen.

## Architecture

- `src/lib/api.ts` — the single central mock API layer for all 9 endpoints,
  every call carrying `Authorization: Bearer <token>`. Flip `USE_MOCK = false`
  and point `BASE_URL` at your backend to go live.
- `src/App.tsx` — view routing, session restore, role-gating, and all state.
- `src/views/*` — one component per screen; `src/components/*` — shared UI.
- `src/styles/global.css` — CSS-variable design tokens (light/dark), fonts,
  keyframes.

Note: injection detection and RBAC live in the mock `api.ts` for demo realism —
your real backend should own that logic; the frontend renders whatever the API
returns.
