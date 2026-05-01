"""
ConfigPilot AI — Chat Sessions API
CRUD endpoints for managing chat sessions and message history.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from typing import Optional
from api.auth import get_current_user
from services.supabase_client import get_supabase_client
from schemas.chat import SessionResponse, SessionListResponse, MessageResponse
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/sessions", tags=["Sessions"])


# ── Request schemas ──────────────────────────────────────────

class CreateSessionRequest(BaseModel):
    title: str = Field(default="New Chat", max_length=120)
    doc_id: Optional[str] = None


class SaveMessageRequest(BaseModel):
    role: str = Field(..., pattern="^(user|assistant)$")
    content: str = Field(..., min_length=1)
    mode: Optional[str] = "standard"
    sources: Optional[list] = []
    latency_ms: Optional[int] = None


class RenameSessionRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=120)


# ── Endpoints ────────────────────────────────────────────────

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


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_session(
    request: CreateSessionRequest,
    user: dict = Depends(get_current_user),
):
    """Create a new chat session."""
    supabase = get_supabase_client()

    try:
        data = {
            "user_id": user["id"],
            "title": request.title,
        }
        if request.doc_id:
            data["doc_id"] = request.doc_id

        result = supabase.table("chat_sessions").insert(data).execute()

        if not result.data:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to create session.",
            )

        s = result.data[0]
        logger.info(f"Session created: {s['id']} for user {user['email']}")
        return SessionResponse(
            id=s["id"],
            user_id=s["user_id"],
            title=s.get("title"),
            doc_id=s.get("doc_id"),
            created_at=str(s.get("created_at", "")),
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to create session: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to create session.",
        )


@router.patch("/{session_id}", status_code=status.HTTP_200_OK)
async def rename_session(
    session_id: str,
    request: RenameSessionRequest,
    user: dict = Depends(get_current_user),
):
    """Rename a chat session."""
    supabase = get_supabase_client()

    try:
        # Verify ownership
        check = (
            supabase.table("chat_sessions")
            .select("id")
            .eq("id", session_id)
            .eq("user_id", user["id"])
            .execute()
        )
        if not check.data:
            raise HTTPException(status_code=404, detail="Session not found.")

        supabase.table("chat_sessions").update(
            {"title": request.title}
        ).eq("id", session_id).execute()

        return {"status": "renamed", "session_id": session_id, "title": request.title}

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to rename session {session_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to rename session.")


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
                sources=m.get("sources", []),
                latency_ms=m.get("latency_ms"),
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


@router.post("/{session_id}/messages", status_code=status.HTTP_201_CREATED)
async def save_message(
    session_id: str,
    request: SaveMessageRequest,
    user: dict = Depends(get_current_user),
):
    """Save a message to a chat session."""
    supabase = get_supabase_client()

    try:
        # Verify ownership
        check = (
            supabase.table("chat_sessions")
            .select("id")
            .eq("id", session_id)
            .eq("user_id", user["id"])
            .execute()
        )
        if not check.data:
            raise HTTPException(status_code=404, detail="Session not found.")

        data = {
            "session_id": session_id,
            "role": request.role,
            "content": request.content,
            "mode": request.mode,
            "sources": request.sources or [],
            "latency_ms": request.latency_ms,
        }

        result = supabase.table("chat_messages").insert(data).execute()

        if not result.data:
            raise HTTPException(status_code=500, detail="Failed to save message.")

        m = result.data[0]
        return MessageResponse(
            id=m["id"],
            session_id=m["session_id"],
            role=m["role"],
            content=m["content"],
            mode=m.get("mode"),
            sources=m.get("sources", []),
            latency_ms=m.get("latency_ms"),
            created_at=str(m.get("created_at", "")),
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to save message to session {session_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to save message.")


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
