from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.core.db import engine, Base
from app.api.auth_routes import router as auth_router
from app.api.documents import router as documents_router
from app.api.search import router as search_router
from app.api.query import router as query_router
from app.api.feedback import router as feedback_router
from app.api.audit import router as audit_router
from app.api.sync import router as sync_router
from app.api.metrics import router as metrics_router
from app.api.suggestions import router as suggestions_router
from app.models import document  # noqa: F401
from app.models import feedback  # noqa: F401
from app.models import audit  # noqa: F401

app = FastAPI(title="SentinelRAG API", version="0.1.0")

# Allow the local frontend (Vite dev server) to call this API from the browser.
# Explicit origin list — required because allow_credentials=True forbids "*".
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(documents_router)
app.include_router(search_router)
app.include_router(query_router)
app.include_router(feedback_router)
app.include_router(audit_router)
app.include_router(sync_router)
app.include_router(metrics_router)
app.include_router(suggestions_router)


@app.on_event("startup")
def on_startup():
    with engine.connect() as conn:
        conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
        conn.execute(text("CREATE EXTENSION IF NOT EXISTS pg_search"))
        conn.commit()
    Base.metadata.create_all(bind=engine)
    with engine.connect() as conn:
        conn.execute(text("""
            CREATE INDEX IF NOT EXISTS document_chunks_bm25_idx
            ON document_chunks
            USING bm25 (id, content)
            WITH (key_field='id')
        """))
        conn.commit()


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/health/db")
def health_db():
    with engine.connect() as conn:
        conn.execute(text("SELECT 1"))
    return {"status": "ok", "db": "connected"}
