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


# Varied phrasings so suggestions across files don't all read "give me an
# overview of X". Rotated by position.
OVERVIEW_TEMPLATES = [
    "Give me an overview of the {t}.",
    "What are the key points in the {t}?",
    "Summarize the {t}.",
    "What's the main takeaway from the {t}?",
]


def _extract_headings(contents: list[str], title: str, limit: int) -> list[str]:
    """Pull genuine section headings out of the document text.

    Only accepts ALL-CAPS section labels (e.g. "EDUCATION", "KEY FIGURES") or
    explicit markdown headings — this avoids grabbing a person's name or the
    document's own title line (a common false positive on resumes).
    """
    title_words = {w.lower() for w in title.split()}
    headings: list[str] = []
    for content in contents:
        for raw_line in (content or "").splitlines():
            is_md = raw_line.strip().startswith("#")
            s = raw_line.strip().lstrip("#").strip()
            if not s or s.endswith(".") or len(s) > 40:
                continue
            words = s.split()
            if not (1 <= len(words) <= 5):
                continue
            is_caps = s.isupper() and len(s) > 3
            if not (is_caps or is_md):
                continue
            # Skip anything that echoes the document title (e.g. the name on a resume).
            if {w.lower() for w in words} & title_words:
                continue
            key = s.title()
            if key not in headings:
                headings.append(key)
            if len(headings) >= limit:
                return headings
    return headings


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
    tmpl_i = 0  # rotates overview phrasings across all cards for variety
    for d in chosen:
        k = counts[d.id]
        title = _title_from_filename(d.filename)

        headings: list[str] = []
        if k > 1:
            rows = (
                db.query(DocumentChunk.content)
                .filter(DocumentChunk.document_id == d.id)
                .limit(3)
                .all()
            )
            headings = _extract_headings([r[0] for r in rows], title, limit=k + 2)

        doc_qs: list[str] = []
        # First card for this doc: an overview-style question (varied phrasing).
        doc_qs.append(OVERVIEW_TEMPLATES[tmpl_i % len(OVERVIEW_TEMPLATES)].format(t=title))
        tmpl_i += 1
        # Extra cards: prefer real section headings, then fall back to more phrasings.
        for h in headings:
            if len(doc_qs) >= k:
                break
            doc_qs.append(f"What does the {title} say about {h}?")
        while len(doc_qs) < k:
            doc_qs.append(OVERVIEW_TEMPLATES[tmpl_i % len(OVERVIEW_TEMPLATES)].format(t=title))
            tmpl_i += 1

        suggestions.extend(doc_qs[:k])

    return {"suggestions": suggestions[:TARGET]}
