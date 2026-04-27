"""
ConfigPilot AI — Document Pydantic Schemas
Request/response models for document endpoints.
"""

from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


class DocumentResponse(BaseModel):
    """Response model for a single document."""
    id: str
    user_id: str
    filename: str
    file_url: Optional[str] = None
    chunk_count: Optional[int] = None
    index_path: Optional[str] = None
    device_tags: List[str] = []
    protocol_tags: List[str] = []
    uploaded_at: Optional[str] = None
    status: str = "processing"


class DocumentListResponse(BaseModel):
    """Response model for listing documents."""
    documents: List[DocumentResponse]
    total: int


class DocumentUploadResponse(BaseModel):
    """Response after uploading a document."""
    id: str
    filename: str
    status: str = "processing"
    message: str = "Document uploaded and processing started."
