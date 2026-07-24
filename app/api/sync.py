from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.core.auth import require_role, CurrentUser
from app.core.db import get_db
from app.models.document import Document, DocumentChunk
from app.services.embeddings import get_embeddings
from app.services.tasks import reembed_document_task

router = APIRouter(prefix="/sync", tags=["sync"])


class SyncRequest(BaseModel):
    document_id: str
    new_text: str


@router.post("/reembed")
def trigger_reembed(
    request: SyncRequest,
    user: CurrentUser = Depends(require_role("admin")),
):
    task = reembed_document_task.delay(request.document_id, request.new_text)
    return {"status": "queued", "task_id": task.id, "document_id": request.document_id}


@router.post("/reembed-all")
async def reembed_all(
    db: Session = Depends(get_db),
    user: CurrentUser = Depends(require_role("admin")),
):
    """Recompute embeddings for every existing chunk, in place.

    Non-destructive: chunk text and page numbers are preserved — only the
    vector column is refreshed (useful after an embedding-model change).
    """
    chunks = db.query(DocumentChunk).all()
    if not chunks:
        return {"status": "ok", "documents_reembedded": 0, "chunks_reembedded": 0}

    embeddings = await get_embeddings([c.content for c in chunks])
    for chunk, embedding in zip(chunks, embeddings):
        chunk.embedding = embedding
    db.commit()

    doc_count = db.query(Document).count()
    return {
        "status": "ok",
        "documents_reembedded": doc_count,
        "chunks_reembedded": len(chunks),
    }
