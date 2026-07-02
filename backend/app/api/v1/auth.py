from fastapi import APIRouter, HTTPException, status

from app.core.security import create_admin_access_token, verify_admin_credentials
from app.schemas.auth import AdminLoginRequest, TokenResponse

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=TokenResponse)
def login_admin(login_in: AdminLoginRequest) -> TokenResponse:
    if not verify_admin_credentials(login_in.username, login_in.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password",
        )

    return TokenResponse(access_token=create_admin_access_token())
