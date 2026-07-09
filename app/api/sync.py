from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.core.auth import require_role, CurrentUser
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
