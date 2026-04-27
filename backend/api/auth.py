"""
ConfigPilot AI — Authentication API
Firebase token verification middleware and auth endpoints.
"""

from fastapi import APIRouter, Depends, HTTPException, Header, status
from services.firebase import verify_firebase_token
from services.supabase_client import get_supabase_client
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


async def get_current_user(authorization: str = Header(..., description="Bearer <firebase_id_token>")) -> dict:
    """
    FastAPI dependency that extracts and verifies the Firebase ID token
    from the Authorization header, then upserts the user in Supabase.

    Returns:
        User dict with id, firebase_uid, email, display_name.

    Raises:
        HTTPException 401: If the token is missing, invalid, or expired.
    """
    # Extract token from "Bearer <token>" header
    if not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authorization header must start with 'Bearer'.",
        )

    token = authorization[7:]  # Strip "Bearer " prefix
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="No token provided.",
        )

    # Verify token with Firebase
    logger.info(f"Token length: {len(token)}, starts with: {token[:20]}...")
    try:
        decoded = verify_firebase_token(token)
    except ValueError as e:
        logger.warning(f"Token verification failed: {e} (token length={len(token)})")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(e),
        )

    firebase_uid = decoded.get("uid")
    email = decoded.get("email", "")
    display_name = decoded.get("name", "")

    if not firebase_uid:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token: missing UID.",
        )

    # Upsert user in Supabase
    try:
        supabase = get_supabase_client()
        result = supabase.table("users").select("*").eq("firebase_uid", firebase_uid).execute()

        if result.data:
            user = result.data[0]
        else:
            # Create new user
            new_user = {
                "firebase_uid": firebase_uid,
                "email": email,
                "display_name": display_name,
            }
            insert_result = supabase.table("users").insert(new_user).execute()
            user = insert_result.data[0]
            logger.info(f"New user created: {email} ({firebase_uid})")

    except Exception as e:
        logger.error(f"Supabase user upsert failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to process user account.",
        )

    return {
        "id": user["id"],
        "firebase_uid": firebase_uid,
        "email": email,
        "display_name": display_name,
    }


@router.post("/verify")
async def verify_auth(user: dict = Depends(get_current_user)):
    """
    Verify a Firebase token and return the user profile.
    Called on initial login to establish the user in the backend.
    """
    return {
        "status": "authenticated",
        "user": user,
    }
