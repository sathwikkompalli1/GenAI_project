"""
ConfigPilot AI — Application Configuration
Reads all settings from environment variables via Pydantic Settings.
"""

from pydantic_settings import BaseSettings
from pydantic import Field
from functools import lru_cache


class Settings(BaseSettings):
    """Central configuration loaded from .env file."""

    # ── Groq LLM ──
    groq_api_key: str = Field(..., description="Groq Cloud API key")

    # ── Firebase Admin SDK ──
    firebase_credentials_file: str = Field(..., description="Path to Firebase Admin SDK JSON file")

    # ── Supabase ──
    supabase_url: str = Field(..., description="Supabase project URL")
    supabase_service_key: str = Field(..., description="Supabase service role key")

    # ── FAISS ──
    faiss_index_dir: str = Field(default="./faiss_indexes", description="Directory for FAISS index files")

    # ── App Settings ──
    max_file_size_mb: int = Field(default=25, description="Maximum upload file size in MB")
    top_k_retrieval: int = Field(default=5, description="Number of chunks to retrieve")
    reranker_model: str = Field(
        default="cross-encoder/ms-marco-MiniLM-L-6-v2",
        description="Cross-encoder model for reranking",
    )

    # ── CORS ──
    frontend_url: str = Field(default="http://localhost:5173", description="Frontend origin for CORS")

    model_config = {
        "env_file": ".env",
        "env_file_encoding": "utf-8",
        "case_sensitive": False,
    }


@lru_cache()
def get_settings() -> Settings:
    """Cached settings singleton — reads .env once."""
    return Settings()
