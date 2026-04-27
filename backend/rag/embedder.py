"""
ConfigPilot AI — Embedding Service
Singleton wrapper around SentenceTransformer for generating embeddings.
"""

import numpy as np
from sentence_transformers import SentenceTransformer
import logging

logger = logging.getLogger(__name__)

_embedder_instance = None

MODEL_NAME = "all-MiniLM-L6-v2"
EMBEDDING_DIM = 384


class Embedder:
    """Wraps SentenceTransformer for document and query embedding."""

    def __init__(self, model_name: str = MODEL_NAME):
        logger.info(f"Loading embedding model: {model_name}...")
        self.model = SentenceTransformer(model_name)
        self.dim = EMBEDDING_DIM
        logger.info(f"Embedding model loaded ({self.dim}-dim).")

    def embed(self, texts: list[str]) -> np.ndarray:
        """
        Embed a list of texts into dense vectors.

        Args:
            texts: List of text strings to embed.

        Returns:
            Numpy array of shape (len(texts), dim), L2-normalized, float32.
        """
        if not texts:
            return np.empty((0, self.dim), dtype="float32")

        embeddings = self.model.encode(
            texts,
            normalize_embeddings=True,
            show_progress_bar=len(texts) > 50,
            batch_size=64,
        )
        return embeddings.astype("float32")

    def embed_query(self, query: str) -> np.ndarray:
        """
        Embed a single query string.

        Args:
            query: The query text.

        Returns:
            Numpy array of shape (1, dim).
        """
        return self.embed([query])


def get_embedder() -> Embedder:
    """Get the singleton Embedder instance (lazy-loaded)."""
    global _embedder_instance
    if _embedder_instance is None:
        _embedder_instance = Embedder()
    return _embedder_instance
