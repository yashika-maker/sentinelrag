from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.core.db import get_db
from app.core.auth import get_current_user, CurrentUser
from app.models.feedback import Feedback

router = APIRouter(prefix="/feedback", tags=["feedback"])


class FeedbackRequest(BaseModel):
    query: str
    answer: str
    helpful: bool


@router.post("/")
def submit_feedback(
    request: FeedbackRequest,
    db: Session = Depends(get_db),
    user: CurrentUser = Depends(get_current_user),
):
    fb = Feedback(
        user_id=user.user_id,
        query=request.query,
        answer=request.answer,
        helpful=request.helpful,
    )
    db.add(fb)
    db.commit()
    return {"status": "recorded", "helpful": request.helpful}
