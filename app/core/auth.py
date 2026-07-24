from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, JWTError
from pydantic import BaseModel

from app.core.config import settings
from app.core.jwks import get_jwks, get_issuer

bearer_scheme = HTTPBearer(auto_error=True)


class CurrentUser(BaseModel):
    user_id: str
    username: str
    roles: list[str]
    department: str | None = None
    name: str | None = None
    email: str | None = None


def _find_key(jwks: dict, kid: str) -> dict | None:
    for key in jwks.get("keys", []):
        if key.get("kid") == kid:
            return key
    return None


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
) -> CurrentUser:
    token = credentials.credentials

    try:
        unverified_header = jwt.get_unverified_header(token)
    except JWTError:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Malformed token")

    kid = unverified_header.get("kid")
    jwks = get_jwks()
    key = _find_key(jwks, kid)
    if key is None:
        get_jwks.cache_clear()
        jwks = get_jwks()
        key = _find_key(jwks, kid)
    if key is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Unknown signing key")

    try:
        payload = jwt.decode(
            token,
            key,
            algorithms=["RS256"],
            audience=settings.KEYCLOAK_CLIENT_ID,
            options={"verify_aud": False, "verify_iss": False},
        )
    except JWTError as e:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, f"Invalid token: {e}")

    # Same Keycloak realm is reachable at two addresses: the public URL
    # (browser-facing) and the internal Docker URL (backend-facing). Tokens
    # minted via either path are signed by the same realm keys, so accept both
    # issuer strings. Signature and expiry are still fully verified above.
    allowed_issuers = {
        f"{settings.KEYCLOAK_PUBLIC_URL}/realms/{settings.KEYCLOAK_REALM}",
        f"{settings.KEYCLOAK_URL}/realms/{settings.KEYCLOAK_REALM}",
    }
    if payload.get("iss") not in allowed_issuers:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid token issuer")

    realm_roles = payload.get("realm_access", {}).get("roles", [])
    client_roles = (
        payload.get("resource_access", {})
        .get(settings.KEYCLOAK_CLIENT_ID, {})
        .get("roles", [])
    )
    roles = list(set(realm_roles + client_roles))

    department = payload.get("department")

    if not roles:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "No role assigned to this account")

    return CurrentUser(
        user_id=payload["sub"],
        username=payload.get("preferred_username", payload["sub"]),
        roles=roles,
        department=department,
        name=payload.get("name") or payload.get("given_name"),
        email=payload.get("email"),
    )


def require_role(*allowed_roles: str):
    def checker(user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
        if not set(user.roles) & set(allowed_roles):
            raise HTTPException(status.HTTP_403_FORBIDDEN, "Insufficient role for this action")
        return user
    return checker
