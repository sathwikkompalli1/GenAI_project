"""
ConfigPilot AI — Document API Endpoints
Upload, list, and delete documents with ingestion pipeline integration.
"""

import os
import uuid
import asyncio
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, BackgroundTasks, status
from api.auth import get_current_user
from services.supabase_client import get_supabase_client
from rag.ingestion import process_document
from schemas.document import DocumentResponse, DocumentListResponse, DocumentUploadResponse
from config import get_settings
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/documents", tags=["Documents"])

# Allowed MIME types for upload
ALLOWED_TYPES = {
    "application/pdf": ".pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
    "application/msword": ".doc",
}

UPLOAD_DIR = "./uploads"


@router.post("/upload", response_model=DocumentUploadResponse, status_code=status.HTTP_202_ACCEPTED)
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(..., description="PDF or DOCX file to upload"),
    user: dict = Depends(get_current_user),
):
    """
    Upload a PDF or DOCX document for processing.
    The file is validated, saved, and a background task is started
    to extract text, chunk, embed, and build the FAISS index.
    """
    settings = get_settings()
    supabase = get_supabase_client()

    # ── Validate file type ──
    content_type = file.content_type
    if content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type: {content_type}. Allowed: PDF, DOCX.",
        )

    # ── Validate file size ──
    file_content = await file.read()
    file_size_mb = len(file_content) / (1024 * 1024)
    if file_size_mb > settings.max_file_size_mb:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File too large ({file_size_mb:.1f}MB). Maximum: {settings.max_file_size_mb}MB.",
        )

    # ── Save file temporarily ──
    doc_id = str(uuid.uuid4())
    ext = ALLOWED_TYPES[content_type]
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    file_path = os.path.join(UPLOAD_DIR, f"{doc_id}{ext}")

    try:
        with open(file_path, "wb") as f:
            f.write(file_content)
    except IOError as e:
        logger.error(f"Failed to save uploaded file: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to save uploaded file.",
        )

    # ── Create Supabase record ──
    try:
        doc_record = {
            "id": doc_id,
            "user_id": user["id"],
            "filename": file.filename,
            "status": "processing",
        }
        supabase.table("documents").insert(doc_record).execute()
    except Exception as e:
        logger.error(f"Failed to create document record: {e}")
        # Clean up saved file
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to create document record.",
        )

    # ── Kick off background ingestion ──
    background_tasks.add_task(
        _run_ingestion, file_path, doc_id, file.filename, user["id"]
    )

    logger.info(f"Document upload accepted: {file.filename} (doc_id={doc_id})")

    return DocumentUploadResponse(
        id=doc_id,
        filename=file.filename,
        status="processing",
        message="Document uploaded successfully. Processing has started.",
    )


async def _run_ingestion(file_path: str, doc_id: str, filename: str, user_id: str):
    """Run the document ingestion pipeline as a background task."""
    try:
        await process_document(file_path, doc_id, filename, user_id)
        logger.info(f"Background ingestion completed for {filename} (doc_id={doc_id})")
    except Exception as e:
        logger.error(f"Background ingestion failed for {filename}: {e}")


@router.get("", response_model=DocumentListResponse)
async def list_documents(user: dict = Depends(get_current_user)):
    """List all documents uploaded by the current user."""
    supabase = get_supabase_client()

    try:
        result = (
            supabase.table("documents")
            .select("*")
            .eq("user_id", user["id"])
            .order("uploaded_at", desc=True)
            .execute()
        )

        documents = [
            DocumentResponse(
                id=doc["id"],
                user_id=doc["user_id"],
                filename=doc["filename"],
                file_url=doc.get("file_url"),
                chunk_count=doc.get("chunk_count"),
                index_path=doc.get("index_path"),
                device_tags=doc.get("device_tags", []),
                protocol_tags=doc.get("protocol_tags", []),
                uploaded_at=str(doc.get("uploaded_at", "")),
                status=doc.get("status", "processing"),
            )
            for doc in result.data
        ]

        return DocumentListResponse(documents=documents, total=len(documents))

    except Exception as e:
        logger.error(f"Failed to list documents: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve documents.",
        )


@router.delete("/{doc_id}", status_code=status.HTTP_200_OK)
async def delete_document(doc_id: str, user: dict = Depends(get_current_user)):
    """
    Delete a document and its associated FAISS index.
    Only the owning user can delete their documents.
    """
    supabase = get_supabase_client()

    try:
        # Verify ownership
        result = (
            supabase.table("documents")
            .select("*")
            .eq("id", doc_id)
            .eq("user_id", user["id"])
            .execute()
        )

        if not result.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Document not found or access denied.",
            )

        doc = result.data[0]

        # Delete FAISS index files
        index_path = doc.get("index_path")
        if index_path:
            from rag.faiss_store import delete_index
            delete_index(index_path)

        # Delete Supabase record
        supabase.table("documents").delete().eq("id", doc_id).execute()

        logger.info(f"Document deleted: {doc['filename']} (doc_id={doc_id})")

        return {"status": "deleted", "doc_id": doc_id}

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to delete document {doc_id}: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete document.",
        )
