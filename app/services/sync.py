import uuid

from app.core.db import SessionLocal
from app.models.document import Document, DocumentChunk
from app.services.chunking import chunk_text
from app.services.embeddings import get_embeddings


def reembed_document_sync(document_id: str, new_text: str) -> dict:
    import asyncio

    db = SessionLocal()
    try:
        doc = db.query(Document).filter(Document.id == document_id).first()
        if not doc:
            return {"error": "document not found"}

        db.query(DocumentChunk).filter(DocumentChunk.document_id == doc.id).delete()
        db.flush()

        chunks = chunk_text(new_text)
        if not chunks:
            db.commit()
            return {"document_id": document_id, "chunks_created": 0}

        embeddings = asyncio.run(get_embeddings(chunks))

        for content, embedding in zip(chunks, embeddings):
            db.add(DocumentChunk(
                id=uuid.uuid4(),
                document_id=doc.id,
                content=content,
                page_number=0,
                embedding=embedding,
                department=doc.department,
                access_role=doc.access_role,
            ))
        db.commit()
        return {"document_id": document_id, "chunks_created": len(chunks)}
    finally:
        db.close()
