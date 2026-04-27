"""
ConfigPilot AI — Query Retriever
Handles query embedding, FAISS search, and result ranking.
"""

import os
import logging
from config import get_settings
from rag.embedder import get_embedder
from rag.faiss_store import load_index, search

logger = logging.getLogger(__name__)


async def retrieve_chunks(
    query: str,
    doc_id: str,
    top_k: int = 5,
    device_filter: str = None,
) -> list[dict]:
    """
    Retrieve relevant chunks for a query from the document's FAISS index.

    Pipeline:
        1. Resolve the index directory for the given doc_id
        2. Load the FAISS index + metadata from disk
        3. Embed the query using the shared Embedder
        4. Search the index for top-K most similar chunks
        5. Apply optional device filter

    Args:
        query: The user's (possibly rewritten) search query.
        doc_id: UUID of the document to search.
        top_k: Number of chunks to retrieve.
        device_filter: Optional device type filter (router/switch/firewall).

    Returns:
        List of result dicts with text, filename, chunk_index,
        page_num, device_tags, protocol_tags, and similarity_score.
    """
    settings = get_settings()
    index_dir = os.path.join(settings.faiss_index_dir, doc_id)

    # ── Step 1: Check index exists ──
    if not os.path.exists(index_dir):
        logger.warning(f"No FAISS index found for doc_id={doc_id} at {index_dir}")
        return []

    try:
        # ── Step 2: Load index ──
        index, metadata = load_index(index_dir)
        logger.info(f"Loaded FAISS index for doc_id={doc_id}: {index.ntotal} vectors")

        # ── Step 3: Embed query ──
        embedder = get_embedder()
        query_embedding = embedder.embed_query(query)

        # ── Step 4 & 5: Search with optional filter ──
        results = search(
            index=index,
            metadata=metadata,
            query_embedding=query_embedding,
            top_k=top_k,
            device_filter=device_filter,
        )

        logger.info(
            f"Retrieved {len(results)} chunks for query='{query[:60]}...' "
            f"from doc_id={doc_id} (filter={device_filter})"
        )
        return results

    except FileNotFoundError as e:
        logger.error(f"FAISS index files missing for doc_id={doc_id}: {e}")
        return []
    except Exception as e:
        logger.error(f"Retrieval failed for doc_id={doc_id}: {e}")
        return []
