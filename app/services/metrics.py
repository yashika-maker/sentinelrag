from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.audit import AuditLog
from app.models.feedback import Feedback


def compute_metrics(db: Session) -> dict:
    total_queries = db.query(func.count(AuditLog.id)).scalar() or 0
    blocked_queries = db.query(func.count(AuditLog.id)).filter(AuditLog.blocked == True).scalar() or 0
    allowed_queries = total_queries - blocked_queries

    block_rate = (blocked_queries / total_queries * 100) if total_queries else 0.0

    total_feedback = db.query(func.count(Feedback.id)).scalar() or 0
    helpful_feedback = db.query(func.count(Feedback.id)).filter(Feedback.helpful == True).scalar() or 0
    helpful_rate = (helpful_feedback / total_feedback * 100) if total_feedback else 0.0

    reason_rows = (
        db.query(AuditLog.guardrail_result, func.count(AuditLog.id))
        .filter(AuditLog.blocked == True)
        .group_by(AuditLog.guardrail_result)
        .all()
    )
    block_reasons = {reason: count for reason, count in reason_rows}

    return {
        "total_queries": total_queries,
        "allowed_queries": allowed_queries,
        "blocked_queries": blocked_queries,
        "block_rate_percent": round(block_rate, 2),
        "total_feedback": total_feedback,
        "helpful_feedback": helpful_feedback,
        "helpful_rate_percent": round(helpful_rate, 2),
        "block_reasons": block_reasons,
    }
