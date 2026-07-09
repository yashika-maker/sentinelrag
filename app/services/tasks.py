from app.core.celery_app import celery_app
from app.services.sync import reembed_document_sync


@celery_app.task(name="reembed_document")
def reembed_document_task(document_id: str, new_text: str) -> dict:
    return reembed_document_sync(document_id, new_text)
