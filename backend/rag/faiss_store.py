"""
ConfigPilot AI — FAISS Vector Store
Handles FAISS index creation, persistence, loading, searching, and deletion.
"""

import os
import pickle
import numpy as np
import faiss
import logging

logger = logging.getLogger(__name__)

INDEX_FILENAME = "index.faiss"
METADATA_FILENAME = "metadata.pkl"
EMBEDDING_DIM = 384


def create_index(embeddings: np.ndarray, metadata: list[dict], index_dir: str) -> str:
    """
    Create a FAISS index from embeddings and persist to disk.

    Args:
        embeddings: Numpy array of shape (n, dim), L2-normalized.
        metadata: List of metadata dicts (one per embedding).
        index_dir: Directory to save index files.

    Returns:
        Path to the saved index directory.
    """
    if embeddings.shape[0] == 0:
        raise ValueError("Cannot create index with zero embeddings.")

    if embeddings.shape[0] != len(metadata):
        raise ValueError(
            f"Embedding count ({embeddings.shape[0]}) does not match "
            f"metadata count ({len(metadata)})."
        )

    os.makedirs(index_dir, exist_ok=True)

    # Inner Product on L2-normalized vectors = Cosine Similarity
    index = faiss.IndexFlatIP(EMBEDDING_DIM)
    index.add(embeddings)

    # Save index
    index_path = os.path.join(index_dir, INDEX_FILENAME)
    faiss.write_index(index, index_path)

    # Save metadata
    metadata_path = os.path.join(index_dir, METADATA_FILENAME)
    with open(metadata_path, "wb") as f:
        pickle.dump(metadata, f)

    logger.info(
        f"FAISS index created: {embeddings.shape[0]} vectors saved to {index_dir}"
    )
    return index_dir


def load_index(index_dir: str) -> tuple[faiss.Index, list[dict]]:
    """
    Load a FAISS index and its metadata from disk.

    Args:
        index_dir: Directory containing index files.

    Returns:
        Tuple of (faiss.Index, metadata_list).

    Raises:
        FileNotFoundError: If index files don't exist.
    """
    index_path = os.path.join(index_dir, INDEX_FILENAME)
    metadata_path = os.path.join(index_dir, METADATA_FILENAME)

    if not os.path.exists(index_path):
        raise FileNotFoundError(f"FAISS index not found: {index_path}")
    if not os.path.exists(metadata_path):
        raise FileNotFoundError(f"Metadata file not found: {metadata_path}")

    index = faiss.read_index(index_path)
    with open(metadata_path, "rb") as f:
        metadata = pickle.load(f)

    logger.info(f"FAISS index loaded from {index_dir}: {index.ntotal} vectors")
    return index, metadata


def search(
    index: faiss.Index,
    metadata: list[dict],
    query_embedding: np.ndarray,
    top_k: int = 5,
    device_filter: str | None = None,
) -> list[dict]:
    """
    Search the FAISS index for the top-K most similar chunks.

    Args:
        index: The FAISS index.
        metadata: Corresponding metadata list.
        query_embedding: Query vector of shape (1, dim).
        top_k: Number of results to return.
        device_filter: Optional device type to filter results.

    Returns:
        List of result dicts with text, metadata, and similarity score.
    """
    # Search more candidates if filtering is needed
    search_k = top_k * 3 if device_filter else top_k
    search_k = min(search_k, index.ntotal)

    scores, indices = index.search(query_embedding, search_k)

    results = []
    for score, idx in zip(scores[0], indices[0]):
        if idx == -1:
            continue  # FAISS returns -1 for missing results

        chunk_meta = metadata[idx]

        # Apply device filter if specified
        if device_filter and device_filter not in chunk_meta.get("device_tags", []):
            continue

        results.append({
            "text": chunk_meta["text"],
            "filename": chunk_meta["filename"],
            "chunk_index": chunk_meta["chunk_index"],
            "page_num": chunk_meta.get("page_num"),
            "device_tags": chunk_meta.get("device_tags", []),
            "protocol_tags": chunk_meta.get("protocol_tags", []),
            "similarity_score": float(score),
        })

        if len(results) >= top_k:
            break

    logger.info(
        f"FAISS search returned {len(results)} results "
        f"(filter={device_filter}, top_k={top_k})"
    )
    return results


def delete_index(index_dir: str) -> bool:
    """
    Delete a FAISS index and its metadata from disk.

    Args:
        index_dir: Directory containing the index files.

    Returns:
        True if successfully deleted.
    """
    try:
        index_path = os.path.join(index_dir, INDEX_FILENAME)
        metadata_path = os.path.join(index_dir, METADATA_FILENAME)

        if os.path.exists(index_path):
            os.remove(index_path)
        if os.path.exists(metadata_path):
            os.remove(metadata_path)
        if os.path.exists(index_dir):
            os.rmdir(index_dir)

        logger.info(f"FAISS index deleted: {index_dir}")
        return True
    except Exception as e:
        logger.error(f"Failed to delete FAISS index at {index_dir}: {e}")
        return False
