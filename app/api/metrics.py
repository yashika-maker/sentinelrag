from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.auth import require_role, CurrentUser
from app.services.metrics import compute_metrics

router = APIRouter(prefix="/metrics", tags=["metrics"])


@router.get("/")
def get_metrics(
    db: Session = Depends(get_db),
    user: CurrentUser = Depends(require_role("admin")),
):
    return compute_metrics(db)
