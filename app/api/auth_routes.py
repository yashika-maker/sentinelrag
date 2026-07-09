from fastapi import APIRouter, Depends

from app.core.auth import get_current_user, require_role, CurrentUser

router = APIRouter(prefix="/auth", tags=["auth"])


@router.get("/me")
def read_current_user(user: CurrentUser = Depends(get_current_user)):
    """Returns the verified identity extracted from the JWT. Use this to sanity-check tokens."""
    return user


@router.get("/hr-only")
def hr_only_endpoint(user: CurrentUser = Depends(require_role("hr"))):
    """Example of a role-gated endpoint — only accessible to users with the 'hr' role."""
    return {"message": f"Welcome, {user.username}. This is HR-only content."}
