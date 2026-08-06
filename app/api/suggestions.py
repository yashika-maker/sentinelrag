import random
import re

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.auth import get_current_user, CurrentUser
from app.models.document import Document, DocumentChunk
from app.services.search import PUBLIC_ROLE

router = APIRouter(prefix="/suggestions", tags=["suggestions"])

TARGET = 4  # number of suggestions shown on the empty chat screen


def _title_from_filename(filename: str) -> str:
    """Turn a filename into a readable title.

    Northwind_Q3_Finance_Memo.pdf   -> "Northwind Q3 Finance Memo"
    CustomerSegmentation_Report_1   -> "Customer Segmentation Report"
    """
    name = re.sub(r"\.[^.]+$", "", filename or "")          # drop extension
    name = name.replace("_", " ").replace("-", " ")
    name = re.sub(r"(?<=[a-z])(?=[A-Z])", " ", name)        # split camelCase
    name = re.sub(r"\s+\d+$", "", name)                     # drop trailing "1"
    name = re.sub(r"\s+", " ", name).strip()
    return name or "this document"


def _extract_headings(contents: list[str], limit: int) -> list[str]:
    """Pull short section-heading-like lines out of the document text."""
    headings: list[str] = []
    for content in contents:
        for raw_line in (content or "").splitlines():
            s = raw_line.strip().lstrip("#").strip()
            if not s or s.endswith(".") or len(s) > 48:
                continue
            words = s.split()
            looks_heading = (
                (s.isupper() and len(s) > 3)          # ALL CAPS heading
                or (2 <= len(words) <= 6 and s.istitle())  # Title Case heading
            )
            if not looks_heading:
                continue
            title = s.title()
            if title not in headings:
                headings.append(title)
            if len(headings) >= limit:
                return headings
    return headings


def _questions_for_doc(title: str, headings: list[str], k: int) -> list[str]:
    qs = [f"Give me an overview of the {title}."]
    for h in headings:
        qs.append(f"What does the {title} say about {h}?")
    qs.append(f"Summarize the key points of the {title}.")
    qs.append(f"What are the main topics in the {title}?")
    out: list[str] = []
    for q in qs:
        if q not in out:
            out.append(q)
    return out[: max(1, k)]


@router.get("/")
def get_suggestions(
    db: Session = Depends(get_db),
    user: CurrentUser = Depends(get_current_user),
):
    """Example questions built from the documents this user can access.

    Distribution: with >=4 accessible documents, pick 4 at random (one question
    each). With fewer, spread 4 questions across them (2 docs -> 2 each, etc.).
    """
    roles = list(dict.fromkeys([*user.roles, PUBLIC_ROLE]))
    docs = db.query(Document).filter(Document.access_role.in_(roles)).all()
    if not docs:
        return {"suggestions": []}

    random.shuffle(docs)

    if len(docs) >= TARGET:
        chosen = docs[:TARGET]
        counts = {d.id: 1 for d in chosen}
    else:
        chosen = docs
        counts = {d.id: 0 for d in docs}
        for i in range(TARGET):
            counts[docs[i % len(docs)].id] += 1

    suggestions: list[str] = []
    for d in chosen:
        k = counts[d.id]
        headings: list[str] = []
        if k > 1:
            rows = (
                db.query(DocumentChunk.content)
                .filter(DocumentChunk.document_id == d.id)
                .limit(3)
                .all()
            )
            headings = _extract_headings([r[0] for r in rows], limit=k + 2)
        suggestions.extend(_questions_for_doc(_title_from_filename(d.filename), headings, k))

    return {"suggestions": suggestions[:TARGET]}
