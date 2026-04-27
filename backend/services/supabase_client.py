"""
ConfigPilot AI — Supabase Client
Initializes and exports the Supabase Python client.
"""

from supabase import create_client, Client
from config import get_settings
from functools import lru_cache
import logging

logger = logging.getLogger(__name__)


@lru_cache()
def get_supabase_client() -> Client:
    """Create and cache a Supabase client instance."""
    settings = get_settings()
    try:
        client = create_client(settings.supabase_url, settings.supabase_service_key)
        logger.info("Supabase client initialized successfully.")
        return client
    except Exception as e:
        logger.error(f"Failed to initialize Supabase client: {e}")
        raise
