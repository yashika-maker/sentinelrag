from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.core.db import get_db
from app.core.auth import require_role, CurrentUser
from app.models.audit import AuditLog

router = APIRouter(prefix="/audit", tags=["audit"])


@router.get("/")
def list_audit_logs(
    limit: int = 50,
    db: Session = Depends(get_db),
    user: CurrentUser = Depends(require_role("admin")),
):
    logs = db.query(AuditLog).order_by(desc(AuditLog.created_at)).limit(limit).all()
    return [
        {
            "id": str(log.id),
            "user_id": log.user_id,
            "username": log.username,
            "roles": log.roles,
            "query": log.query,
            "guardrail_result": log.guardrail_result,
            "blocked": log.blocked,
            "chunks_used": log.chunks_used,
            "created_at": log.created_at.isoformat(),
        }
        for log in logs
    ]
