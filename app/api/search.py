from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.core.db import get_db
from app.core.auth import get_current_user, CurrentUser
from app.services.search import hybrid_search
from app.services.guardrails import check_input

router = APIRouter(prefix="/search", tags=["search"])


class SearchRequest(BaseModel):
    query: str
    top_k: int = 5


@router.post("/")
async def search(
    request: SearchRequest,
    db: Session = Depends(get_db),
    user: CurrentUser = Depends(get_current_user),
):
    guard = check_input(request.query)
    if not guard.allowed:
        raise HTTPException(status_code=400, detail={"blocked": True, "reason": guard.reason})

    results = await hybrid_search(
        db=db,
        query=request.query,
        allowed_roles=user.roles,
        top_k=request.top_k,
    )
    return {"query": request.query, "results": results}
