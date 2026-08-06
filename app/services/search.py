from sqlalchemy import text
from sqlalchemy.orm import Session

from app.services.embeddings import get_embeddings

# Documents tagged with this role are readable by every authenticated user,
# regardless of their specific department role.
PUBLIC_ROLE = "All Staff"

# Relevance gate for retrieved chunks. A chunk is kept only if its cosine
# similarity to the query clears both an absolute floor and a fraction of the
# best-matching chunk's similarity. This drops loosely-related chunks (e.g. a
# keyword match from an unrelated document) so they don't become bogus sources.
MIN_SIMILARITY = 0.15
REL_RATIO = 0.55


async def hybrid_search(
    db: Session,
    query: str,
    allowed_roles: list[str],
    top_k: int = 5,
) -> list[dict]:
    query_embedding = (await get_embeddings([query]))[0]
    embedding_str = "[" + ",".join(str(x) for x in query_embedding) + "]"

    # A user can retrieve chunks scoped to any of their roles, plus anything
    # marked public ("All Staff"). De-duplicated to keep the SQL param tidy.
    search_roles = list(dict.fromkeys([*allowed_roles, PUBLIC_ROLE]))

    vector_sql = text("""
        SELECT id, content, document_id, page_number, department, access_role,
               1 - (embedding <=> :query_embedding) AS score
        FROM document_chunks
        WHERE access_role = ANY(:roles)
        ORDER BY embedding <=> :query_embedding
        LIMIT :limit
    """)
    vector_results = db.execute(
        vector_sql,
        {"query_embedding": embedding_str, "roles": search_roles, "limit": top_k * 2},
    ).fetchall()

    bm25_sql = text("""
        SELECT id, content, document_id, page_number, department, access_role,
               paradedb.score(id) AS score
        FROM document_chunks
        WHERE content @@@ :query AND access_role = ANY(:roles)
        ORDER BY score DESC
        LIMIT :limit
    """)
    try:
        bm25_results = db.execute(
            bm25_sql,
            {"query": query, "roles": search_roles, "limit": top_k * 2},
        ).fetchall()
    except Exception:
        # A malformed BM25/ParadeDB query (e.g. special characters like an
        # apostrophe) aborts the current transaction. Roll it back so the
        # session stays usable and search cleanly degrades to vector-only —
        # otherwise the later audit-log write fails with "transaction is
        # aborted" and the whole request 500s.
        db.rollback()
        bm25_results = []

    rrf_scores: dict = {}
    k = 60

    for rank, row in enumerate(vector_results):
        rrf_scores.setdefault(row.id, {"row": row, "score": 0.0})
        rrf_scores[row.id]["score"] += 1.0 / (k + rank + 1)

    for rank, row in enumerate(bm25_results):
        rrf_scores.setdefault(row.id, {"row": row, "score": 0.0})
        rrf_scores[row.id]["score"] += 1.0 / (k + rank + 1)

    ranked = sorted(rrf_scores.values(), key=lambda x: x["score"], reverse=True)[:top_k]

    # Relevance gate: compute each candidate's cosine similarity to the query and
    # drop those that are far from the best match, so an unrelated document that
    # only keyword-matched a common word isn't returned as a source.
    if ranked:
        ids = [item["row"].id for item in ranked]
        sim_rows = db.execute(
            text("""
                SELECT id, 1 - (embedding <=> :qe) AS sim
                FROM document_chunks
                WHERE id = ANY(:ids)
            """),
            {"qe": embedding_str, "ids": ids},
        ).fetchall()
        sim = {r.id: float(r.sim) for r in sim_rows}
        top_sim = max(sim.values()) if sim else 0.0
        floor = max(MIN_SIMILARITY, top_sim * REL_RATIO)
        filtered = [item for item in ranked if sim.get(item["row"].id, 0.0) >= floor]
        ranked = filtered or ranked[:1]

    return [
        {
            "chunk_id": str(item["row"].id),
            "document_id": str(item["row"].document_id),
            "content": item["row"].content,
            "page_number": item["row"].page_number,
            "department": item["row"].department,
            "access_role": item["row"].access_role,
            "relevance_score": round(item["score"], 4),
        }
        for item in ranked
    ]
