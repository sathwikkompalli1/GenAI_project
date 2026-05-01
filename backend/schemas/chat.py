"""
ConfigPilot AI — Chat Pydantic Schemas
Request/response models for chat endpoints.
"""

from pydantic import BaseModel, Field
from typing import Optional, List, Literal


class ChatQueryRequest(BaseModel):
    """Request model for the main RAG query endpoint."""
    query: str = Field(..., min_length=1, max_length=2000, description="User's natural language query")
    session_id: Optional[str] = Field(None, description="Chat session ID (auto-created if None)")
    doc_id: str = Field(..., description="Document ID to query against")
    mode: Literal["standard", "commands_only", "beginner", "expert"] = Field(
        default="standard", description="Response mode"
    )
    device_filter: Optional[Literal["router", "switch", "firewall"]] = Field(
        None, description="Optional device-type filter for retrieval"
    )
    conversation_history: List[dict] = Field(
        default=[], description="Previous messages [{role, content}, ...]"
    )


class ChatSourceChunk(BaseModel):
    """A retrieved source chunk included in the response."""
    text: str
    filename: str
    chunk_index: int
    similarity_score: float
    page_num: Optional[int] = None


class ChatStreamEvent(BaseModel):
    """A single SSE event in the chat stream."""
    type: Literal["chunk", "sources", "done", "error"]
    content: Optional[str] = None
    chunks: Optional[List[ChatSourceChunk]] = None
    latency_ms: Optional[int] = None
    error: Optional[str] = None


class SessionResponse(BaseModel):
    """Response model for a chat session."""
    id: str
    user_id: str
    title: Optional[str] = None
    doc_id: Optional[str] = None
    created_at: Optional[str] = None


class SessionListResponse(BaseModel):
    """Response model for listing sessions."""
    sessions: List[SessionResponse]


class MessageResponse(BaseModel):
    """Response model for a chat message."""
    id: str
    session_id: str
    role: str
    content: str
    mode: Optional[str] = None
    sources: Optional[List[dict]] = []
    latency_ms: Optional[int] = None
    created_at: Optional[str] = None
