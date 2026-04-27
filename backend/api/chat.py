"""
ConfigPilot AI — Chat API Endpoint
Main RAG query endpoint with SSE streaming.
Full pipeline: rewrite → retrieve → build prompt → stream Groq LLM.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sse_starlette.sse import EventSourceResponse
from api.auth import get_current_user
from schemas.chat import ChatQueryRequest
from rag.rewriter import rewrite_query
from rag.retriever import retrieve_chunks
from rag.prompt_builder import build_prompt
from services.groq_llm import generate_response
from config import get_settings
import json
import time
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/chat", tags=["Chat"])


@router.post("/query")
async def chat_query(
    request: ChatQueryRequest,
    user: dict = Depends(get_current_user),
):
    """
    Main RAG query endpoint — streams response via SSE.

    Pipeline:
        1. Rewrite query for better retrieval
        2. Retrieve relevant chunks from FAISS
        3. Build contextual prompt with mode persona
        4. Stream Groq LLM response as SSE events
    """

    async def event_generator():
        start_time = time.time()

        try:
            # ── Step 1: Rewrite query ──
            logger.info(
                f"Chat query from user={user['email']}: "
                f"'{request.query[:60]}...' mode={request.mode} doc={request.doc_id}"
            )
            rewritten_query = await rewrite_query(request.query)

            # ── Step 2: Retrieve chunks ──
            settings = get_settings()
            chunks = await retrieve_chunks(
                query=rewritten_query,
                doc_id=request.doc_id,
                top_k=settings.top_k_retrieval,
                device_filter=request.device_filter,
            )

            # ── Step 3: Send source chunks to client ──
            source_data = []
            for chunk in chunks:
                source_data.append({
                    "text": chunk.get("text", "")[:300],  # Truncate for display
                    "filename": chunk.get("filename", "unknown"),
                    "chunk_index": chunk.get("chunk_index", 0),
                    "page_num": chunk.get("page_num"),
                    "similarity_score": round(chunk.get("similarity_score", 0), 4),
                })

            yield json.dumps({
                "type": "sources",
                "chunks": source_data,
            })

            # ── Step 4: Build prompt ──
            full_prompt = build_prompt(
                query=request.query,
                context_chunks=chunks,
                mode=request.mode,
                conversation_history=request.conversation_history,
            )

            # ── Step 5: Stream Groq LLM response ──
            chunk_count = 0
            async for text_chunk in _stream_groq(full_prompt):
                chunk_count += 1
                yield json.dumps({
                    "type": "chunk",
                    "content": text_chunk,
                })

            # If no chunks streamed and no context available, send a helpful message
            if chunk_count == 0 and len(chunks) == 0:
                yield json.dumps({
                    "type": "chunk",
                    "content": "I couldn't find any relevant information in the uploaded document for your query. "
                               "Please try rephrasing your question or make sure the document has been processed successfully.",
                })

            # ── Step 6: Send done event ──
            latency_ms = int((time.time() - start_time) * 1000)
            yield json.dumps({
                "type": "done",
                "latency_ms": latency_ms,
            })

            logger.info(
                f"Chat query completed: {chunk_count} chunks streamed, "
                f"{len(chunks)} sources, {latency_ms}ms"
            )

        except Exception as e:
            logger.error(f"Chat query error: {e}", exc_info=True)
            yield json.dumps({
                "type": "error",
                "error": f"An error occurred: {str(e)}",
            })

    return EventSourceResponse(event_generator())


async def _stream_groq(prompt: str):
    """
    Wrapper to stream Groq LLM responses.
    The generate_response function from services.groq_llm is an async generator.
    """
    async for chunk in generate_response(prompt, stream=True):
        yield chunk


@router.post("/validate")
async def validate_config(
    config_text: str,
    user: dict = Depends(get_current_user),
):
    """
    Validate a network configuration snippet using Groq LLM.
    """
    from services.validator import validate_config as run_validation
    result = await run_validation(config_text)
    return result
