import uuid
import io

from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException
from sqlalchemy.orm import Session
from pypdf import PdfReader

from app.core.db import get_db
from app.core.auth import require_role, CurrentUser
from app.models.document import Document, DocumentChunk
from app.services.chunking import chunk_text
from app.services.embeddings import get_embeddings

router = APIRouter(prefix="/documents", tags=["documents"])


@router.post("/upload")
async def upload_document(
    file: UploadFile = File(...),
    department: str = Form(...),
    access_role: str = Form(...),
    db: Session = Depends(get_db),
    user: CurrentUser = Depends(require_role("admin")),
):
    if file.content_type != "application/pdf":
        raise HTTPException(400, "Only PDF files are supported in v1")

    raw = await file.read()
    reader = PdfReader(io.BytesIO(raw))

    doc = Document(
        id=uuid.uuid4(),
        filename=file.filename,
        department=department,
        access_role=access_role,
        uploaded_by=user.user_id,
    )
    db.add(doc)
    db.flush()

    all_chunks_text = []
    chunk_page_map = []
    for page_num, page in enumerate(reader.pages, start=1):
        page_text = page.extract_text() or ""
        page_chunks = chunk_text(page_text)
        all_chunks_text.extend(page_chunks)
        chunk_page_map.extend([page_num] * len(page_chunks))

    if not all_chunks_text:
        db.rollback()
        raise HTTPException(400, "No extractable text found in PDF")

    embeddings = await get_embeddings(all_chunks_text)

    for content, page_num, embedding in zip(all_chunks_text, chunk_page_map, embeddings):
        db.add(DocumentChunk(
            id=uuid.uuid4(),
            document_id=doc.id,
            content=content,
            page_number=page_num,
            embedding=embedding,
            department=department,
            access_role=access_role,
        ))

    db.commit()

    return {
        "document_id": str(doc.id),
        "filename": doc.filename,
        "chunks_created": len(all_chunks_text),
        "department": department,
        "access_role": access_role,
    }


@router.get("/")
def list_documents(
    db: Session = Depends(get_db),
    user: CurrentUser = Depends(require_role("admin")),
):
    docs = db.query(Document).all()
    return [
        {
            "id": str(d.id),
            "filename": d.filename,
            "department": d.department,
            "access_role": d.access_role,
            "uploaded_at": d.uploaded_at.isoformat(),
        }
        for d in docs
    ]


@router.delete("/{document_id}")
def delete_document(
    document_id: str,
    db: Session = Depends(get_db),
    user: CurrentUser = Depends(require_role("admin")),
):
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(404, "Document not found")
    db.delete(doc)
    db.commit()
    return {"deleted": document_id}
