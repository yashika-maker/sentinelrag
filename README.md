# SentinelRAG

A production-style **secure RAG assistant** for internal company knowledge. Users ask questions in natural language and get **grounded, cited answers** drawn only from documents they're authorized to see — with guardrails that block prompt-injection and data-leak attempts, and a full audit trail of every query.

The point of the project isn't "chat with your docs" (anyone can do that) — it's doing it **safely**: role-scoped retrieval, input/output guardrails, and observability.

---

## Features

- **Role-based retrieval** — answers are built only from documents whose access role matches the signed-in user's Keycloak roles; documents tagged `All Staff` are visible to everyone.
- **Hybrid search** — combines vector similarity (pgvector) and BM25 keyword search (ParadeDB `pg_search`) via Reciprocal Rank Fusion, with a relevance gate that drops loosely-related chunks.
- **Guardrails** — input checks block prompt-injection / toxic queries; output checks block responses containing PII-like leaks. Blocked attempts return a safe message and are logged.
- **Grounded citations** — every answer cites the source chunks; the UI shows the distinct source documents and pages.
- **Auth** — Keycloak (OIDC). The frontend never sees the client secret: a backend `/auth/login` proxy exchanges credentials with Keycloak and returns tokens, with silent refresh before the 5-minute access-token expiry.
- **Admin panel** — document upload (PDF / DOCX / TXT), audit log, and usage metrics. Admin routes are enforced server-side by role.
- **Document ingestion** — PyMuPDF/pypdf for PDFs, python-docx for Word, plain text; local embeddings via `sentence-transformers` (all-MiniLM-L6-v2).
- **Auto-generated example questions** — the empty chat suggests questions built from the documents the user can access (no API calls).
- **Demo mode** — sign in as `demo` to explore the whole UI on sample data with no backend required.

---

## Architecture

```
React + Vite + TS (5173)
        │  Authorization: Bearer <JWT>   (silent refresh)
        ▼
FastAPI (8000)  ──►  Keycloak (8081)      auth / JWT verification
   │   │   │
   │   │   └──►  Claude API                grounded answer generation
   │   └──────►  Redis + Celery            background re-embedding
   └──────────►  Postgres + pgvector + pg_search (ParadeDB, 5432)
                                            hybrid BM25 + vector search
```

Query flow: **input guardrail → role-scoped hybrid retrieval → Claude generation → output guardrail → audit log**.

---

## Stack

FastAPI · PostgreSQL + pgvector + ParadeDB (`pg_search`) · Redis + Celery · Keycloak (OIDC) · Anthropic Claude · sentence-transformers · React + Vite + TypeScript.

---

## Getting started

### Prerequisites
- Docker Desktop
- Node.js 18+
- An Anthropic API key

### 1. Configure environment
```bash
cp .env.example .env
```
Edit `.env` and set:
- `ANTHROPIC_API_KEY` — your Anthropic key
- `KEYCLOAK_CLIENT_SECRET` — from Keycloak → Clients → `sentinelrag-api` → Credentials

### 2. Start the backend (Postgres, Keycloak, Redis, API, worker)
```bash
docker compose up -d --build
# wait ~15s, then:
curl -s http://localhost:8000/health   # -> {"status":"ok"}
```

### 3. Start the frontend
```bash
cd frontend
npm install
npm run dev            # http://localhost:5173
```

### 4. Sign in
- **Demo (no backend needed):** username `demo`, any password — explores the UI on sample data.
- **Real backend:** username `hr-user-2`, password `TestPass123` (this user holds the `hr` and `admin` roles).

> Keycloak note: the `sentinelrag-api` client must have **Direct Access Grants** enabled, and the realm's frontend URL should be `http://localhost:8081` so token issuers match.

---

## Access-role model

A document's **access role** controls who can retrieve it:

| Access role        | Who can see it                          |
| ------------------ | --------------------------------------- |
| `All Staff`        | every authenticated user                |
| `hr` / `admin` / … | only users holding that Keycloak role   |

This is what makes the security story demonstrable:

- Upload a doc as **Finance** → an HR user gets *"I couldn't find that information"* (retrieval never sees it).
- Upload the same doc as **All Staff** → everyone can retrieve it.

Enforcement is server-side; the UI role check is only cosmetic.

---

## Testing

Run the end-to-end endpoint check against a running backend:
```bash
bash verify_integration.sh
```
It logs in as `hr-user-2` and exercises login, refresh, `auth/me`, allowed and blocked queries, feedback, documents, audit, metrics, and re-embedding — printing PASS/FAIL for each.

Adversarial prompt-injection suite (reports catch rate):
```bash
python tests/redteam.py <access_token>
```

---

## Project layout

```
app/
  api/         auth, query, documents, feedback, audit, metrics, sync, suggestions
  core/        config, db, auth (JWT), jwks, celery
  services/    search (hybrid), generation (Claude), guardrails, embeddings, chunking
frontend/
  src/         React app — views, components, api client (lib/api.ts)
verify_integration.sh   end-to-end API smoke test
```

---

## Notes

- Embeddings run locally, so no OpenAI key is required.
- `docker-compose.yml` uses local dev passwords for Postgres/Keycloak — fine for local use; change them for any real deployment.
- Secrets live only in `.env` (gitignored); never commit real keys.
