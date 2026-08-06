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


PDF_TYPES = {"application/pdf"}
DOCX_TYPES = {
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/msword",
}
TXT_TYPES = {"text/plain", "text/markdown"}


def _extract_pdf_pages(raw: bytes) -> list[str]:
    """Extract text per page from a PDF.

    Uses PyMuPDF first (much better on multi-column / styled layouts like
    resumes), and falls back to pypdf if PyMuPDF is unavailable or yields
    nothing.
    """
    # Primary: PyMuPDF (imported as fitz)
    try:
        import fitz  # PyMuPDF

        pages: list[str] = []
        with fitz.open(stream=raw, filetype="pdf") as pdf:
            for page in pdf:
                pages.append(page.get_text("text") or "")
        if any(p.strip() for p in pages):
            return pages
    except Exception:
        pass

    # Fallback: pypdf
    reader = PdfReader(io.BytesIO(raw))
    return [(page.extract_text() or "") for page in reader.pages]


def _extract_docx_text(raw: bytes) -> str:
    """Extract text from a .docx file, including table cells."""
    from docx import Document as DocxDocument  # python-docx (lazy import)

    doc = DocxDocument(io.BytesIO(raw))
    parts: list[str] = []
    for para in doc.paragraphs:
        if para.text and para.text.strip():
            parts.append(para.text)
    for table in doc.tables:
        for row in table.rows:
            cells = [c.text.strip() for c in row.cells if c.text and c.text.strip()]
            if cells:
                parts.append(" | ".join(cells))
    return "\n".join(parts)


def _extract_pages(raw: bytes, filename: str | None, content_type: str | None) -> list[str]:
    """Return a list of text "pages" from a PDF, DOCX, or TXT file.

    PDFs yield one entry per page; DOCX/TXT yield a single entry (chunking
    splits them afterwards). Dispatch is by content type, falling back to the
    filename extension since browsers report DOCX types inconsistently.
    """
    name = (filename or "").lower()
    ctype = (content_type or "").lower()

    if ctype in PDF_TYPES or name.endswith(".pdf"):
        return _extract_pdf_pages(raw)
    if ctype in DOCX_TYPES or name.endswith(".docx"):
        return [_extract_docx_text(raw)]
    if ctype in TXT_TYPES or name.endswith((".txt", ".md")):
        return [raw.decode("utf-8", errors="ignore")]

    raise HTTPException(400, "Unsupported file type. Upload a PDF, DOCX, or TXT file.")


@router.post("/upload")
async def upload_document(
    file: UploadFile = File(...),
    department: str = Form(...),
    access_role: str = Form(...),
    db: Session = Depends(get_db),
    user: CurrentUser = Depends(require_role("admin")),
):
    raw = await file.read()
    pages = _extract_pages(raw, file.filename, file.content_type)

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
    for page_num, page_text in enumerate(pages, start=1):
        page_chunks = chunk_text(page_text or "")
        all_chunks_text.extend(page_chunks)
        chunk_page_map.extend([page_num] * len(page_chunks))

    if not all_chunks_text:
        db.rollback()
        raise HTTPException(400, "No extractable text found in the document")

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
