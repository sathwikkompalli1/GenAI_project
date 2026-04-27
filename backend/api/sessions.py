"""
ConfigPilot AI — Chat Sessions API
CRUD endpoints for managing chat sessions and message history.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from api.auth import get_current_user
from services.supabase_client import get_supabase_client
from schemas.chat import SessionResponse, SessionListResponse, MessageResponse
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/sessions", tags=["Sessions"])


@router.get("", response_model=SessionListResponse)
async def list_sessions(user: dict = Depends(get_current_user)):
    """List all chat sessions for the current user, ordered by most recent."""
    supabase = get_supabase_client()

    try:
        result = (
            supabase.table("chat_sessions")
            .select("*")
            .eq("user_id", user["id"])
            .order("created_at", desc=True)
            .execute()
        )

        sessions = [
            SessionResponse(
                id=s["id"],
                user_id=s["user_id"],
                title=s.get("title"),
                doc_id=s.get("doc_id"),
                created_at=str(s.get("created_at", "")),
            )
            for s in result.data
        ]

        return SessionListResponse(sessions=sessions)

    except Exception as e:
        logger.error(f"Failed to list sessions: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve sessions.",
        )


@router.get("/{session_id}/messages")
async def get_session_messages(session_id: str, user: dict = Depends(get_current_user)):
    """Retrieve all messages for a specific chat session."""
    supabase = get_supabase_client()

    try:
        # Verify session ownership
        session_result = (
            supabase.table("chat_sessions")
            .select("*")
            .eq("id", session_id)
            .eq("user_id", user["id"])
            .execute()
        )

        if not session_result.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Session not found or access denied.",
            )

        # Fetch messages
        messages_result = (
            supabase.table("chat_messages")
            .select("*")
            .eq("session_id", session_id)
            .order("created_at", desc=False)
            .execute()
        )

        messages = [
            MessageResponse(
                id=m["id"],
                session_id=m["session_id"],
                role=m["role"],
                content=m["content"],
                mode=m.get("mode"),
                created_at=str(m.get("created_at", "")),
            )
            for m in messages_result.data
        ]

        return {"messages": messages}

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get messages for session {session_id}: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve messages.",
        )


@router.delete("/{session_id}", status_code=status.HTTP_200_OK)
async def delete_session(session_id: str, user: dict = Depends(get_current_user)):
    """Delete a chat session and all its messages."""
    supabase = get_supabase_client()

    try:
        # Verify ownership
        result = (
            supabase.table("chat_sessions")
            .select("*")
            .eq("id", session_id)
            .eq("user_id", user["id"])
            .execute()
        )

        if not result.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Session not found or access denied.",
            )

        # Delete messages first (cascade)
        supabase.table("chat_messages").delete().eq("session_id", session_id).execute()

        # Delete session
        supabase.table("chat_sessions").delete().eq("id", session_id).execute()

        logger.info(f"Session deleted: {session_id}")
        return {"status": "deleted", "session_id": session_id}

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to delete session {session_id}: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete session.",
        )
