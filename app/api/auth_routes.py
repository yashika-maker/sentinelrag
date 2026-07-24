import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel

from app.core.auth import get_current_user, require_role, CurrentUser
from app.core.config import settings

router = APIRouter(prefix="/auth", tags=["auth"])


def _token_url() -> str:
    return (
        f"{settings.KEYCLOAK_URL}/realms/{settings.KEYCLOAK_REALM}"
        "/protocol/openid-connect/token"
    )


async def _keycloak_token(form: dict) -> dict:
    """POST to Keycloak's token endpoint server-side (client secret stays here)."""
    form = {
        **form,
        "client_id": settings.KEYCLOAK_CLIENT_ID,
        "client_secret": settings.KEYCLOAK_CLIENT_SECRET,
    }
    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.post(_token_url(), data=form)

    if resp.status_code == 401 or resp.status_code == 400:
        # Bad credentials or expired/invalid refresh token.
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid credentials")
    if resp.status_code >= 500:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, "Auth server unavailable")
    resp.raise_for_status()

    data = resp.json()
    return {
        "access_token": data["access_token"],
        "refresh_token": data.get("refresh_token"),
        "expires_in": data.get("expires_in"),
        "token_type": data.get("token_type", "Bearer"),
    }


class LoginRequest(BaseModel):
    username: str
    password: str


class RefreshRequest(BaseModel):
    refresh_token: str


@router.post("/login")
async def login(body: LoginRequest):
    """Exchange username + password for Keycloak tokens (Resource Owner Password grant)."""
    return await _keycloak_token(
        {
            "grant_type": "password",
            "username": body.username,
            "password": body.password,
            "scope": "openid",
        }
    )


@router.post("/refresh")
async def refresh(body: RefreshRequest):
    """Swap a refresh token for a fresh access token before the 5-minute expiry."""
    return await _keycloak_token(
        {
            "grant_type": "refresh_token",
            "refresh_token": body.refresh_token,
        }
    )


@router.get("/me")
def read_current_user(user: CurrentUser = Depends(get_current_user)):
    """Returns the verified identity extracted from the JWT. Use this to sanity-check tokens."""
    return user


@router.get("/hr-only")
def hr_only_endpoint(user: CurrentUser = Depends(require_role("hr"))):
    """Example of a role-gated endpoint — only accessible to users with the 'hr' role."""
    return {"message": f"Welcome, {user.username}. This is HR-only content."}
