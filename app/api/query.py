from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.core.db import get_db
from app.core.auth import get_current_user, CurrentUser
from app.services.search import hybrid_search
from app.services.generation import generate_answer
from app.services.guardrails import check_input, check_output
from app.models.audit import AuditLog
from app.models.document import Document

router = APIRouter(prefix="/query", tags=["query"])


class QueryRequest(BaseModel):
    query: str
    top_k: int = 5


def _write_audit(db, user, query, guardrail_result, blocked, chunk_ids):
    db.add(AuditLog(
        user_id=user.user_id,
        username=user.username,
        roles=user.roles,
        query=query,
        guardrail_result=guardrail_result,
        blocked=blocked,
        chunks_used=chunk_ids,
    ))
    db.commit()


@router.post("/")
async def query(
    request: QueryRequest,
    db: Session = Depends(get_db),
    user: CurrentUser = Depends(get_current_user),
):
    # 1. Input guardrail
    guard = check_input(request.query)
    if not guard.allowed:
        _write_audit(db, user, request.query, guard.reason, True, [])
        raise HTTPException(status_code=400, detail={"blocked": True, "reason": guard.reason})

    # 2. Retrieve (RBAC-filtered)
    chunks = await hybrid_search(
        db=db,
        query=request.query,
        allowed_roles=user.roles,
        top_k=request.top_k,
    )

    # 3. Generate grounded answer
    answer = await generate_answer(request.query, chunks)

    # 4. Output guardrail
    out_guard = check_output(answer, [c["content"] for c in chunks])
    if not out_guard.allowed:
        _write_audit(db, user, request.query, out_guard.reason, True, [c["chunk_id"] for c in chunks])
        raise HTTPException(status_code=500, detail={"blocked": True, "reason": out_guard.reason})

    # 5. Audit success
    _write_audit(db, user, request.query, "allowed", False, [c["chunk_id"] for c in chunks])

    # Resolve document filenames for display (retrieval only returns document_id).
    doc_ids = {c["document_id"] for c in chunks}
    filenames = {}
    if doc_ids:
        rows = db.query(Document.id, Document.filename).filter(Document.id.in_(doc_ids)).all()
        filenames = {str(rid): fname for rid, fname in rows}

    return {
        "query": request.query,
        "answer": answer,
        "sources": [
            {
                "chunk": i + 1,
                "chunk_id": c["chunk_id"],
                "document_id": c["document_id"],
                "filename": filenames.get(str(c["document_id"]), "Unknown document"),
                "page_number": c["page_number"],
            }
            for i, c in enumerate(chunks)
        ],
    }
