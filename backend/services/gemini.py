"""
ConfigPilot AI — Gemini API Client
Handles streaming and non-streaming calls to Google Gemini.
"""

import google.generativeai as genai
from config import get_settings
import logging

logger = logging.getLogger(__name__)

_model = None


def _init_gemini():
    """Initialize the Gemini client (idempotent)."""
    global _model
    if _model is not None:
        return _model

    settings = get_settings()
    genai.configure(api_key=settings.gemini_api_key)
    _model = genai.GenerativeModel("gemini-2.0-flash")
    logger.info("Gemini API client initialized (gemini-2.0-flash).")
    return _model


def get_gemini_model():
    """Get the cached Gemini model instance."""
    return _init_gemini()


async def generate_response(prompt: str, stream: bool = True):
    """
    Generate a response from Gemini.

    Args:
        prompt: The full assembled prompt string.
        stream: Whether to stream the response.

    Yields:
        Text chunks if streaming, or returns full text if not.
    """
    model = get_gemini_model()
    try:
        if stream:
            response = model.generate_content(prompt, stream=True)
            for chunk in response:
                if chunk.text:
                    yield chunk.text
        else:
            response = model.generate_content(prompt)
            yield response.text
    except Exception as e:
        logger.error(f"Gemini API call failed: {e}")
        raise
