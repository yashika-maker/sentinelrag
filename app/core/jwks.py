import httpx
from functools import lru_cache

from app.core.config import settings


@lru_cache
def get_jwks():
    """Fetch Keycloak's public signing keys (cached for process lifetime)."""
    url = f"{settings.KEYCLOAK_URL}/realms/{settings.KEYCLOAK_REALM}/protocol/openid-connect/certs"
    resp = httpx.get(url, timeout=5.0)
    resp.raise_for_status()
    return resp.json()


def get_issuer() -> str:
    return f"{settings.KEYCLOAK_PUBLIC_URL}/realms/{settings.KEYCLOAK_REALM}"
