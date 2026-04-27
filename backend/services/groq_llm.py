"""
ConfigPilot AI — Groq LLM Client
Handles streaming and non-streaming calls to Groq (LLaMA 3 via Groq Cloud).
"""

from groq import Groq
from config import get_settings
import logging

logger = logging.getLogger(__name__)

_client = None
_MODEL_ID = "llama-3.3-70b-versatile"


def _init_groq() -> Groq:
    """Initialize the Groq client (idempotent)."""
    global _client
    if _client is not None:
        return _client

    settings = get_settings()
    _client = Groq(api_key=settings.groq_api_key)
    logger.info(f"Groq client initialized (model: {_MODEL_ID}).")
    return _client


def get_groq_client() -> Groq:
    """Get the cached Groq client instance."""
    return _init_groq()


def groq_generate_sync(prompt: str) -> str:
    """
    Generate a non-streaming response from Groq.

    Args:
        prompt: The full assembled prompt string.

    Returns:
        The full response text.
    """
    client = get_groq_client()
    try:
        chat_completion = client.chat.completions.create(
            messages=[{"role": "user", "content": prompt}],
            model=_MODEL_ID,
            temperature=0.4,
            max_tokens=4096,
        )
        return chat_completion.choices[0].message.content
    except Exception as e:
        logger.error(f"Groq API call failed: {e}")
        raise


async def generate_response(prompt: str, stream: bool = True):
    """
    Generate a response from Groq.

    Args:
        prompt: The full assembled prompt string.
        stream: Whether to stream the response.

    Yields:
        Text chunks if streaming, or returns full text if not.
    """
    client = get_groq_client()
    try:
        if stream:
            stream_response = client.chat.completions.create(
                messages=[{"role": "user", "content": prompt}],
                model=_MODEL_ID,
                temperature=0.4,
                max_tokens=4096,
                stream=True,
            )
            for chunk in stream_response:
                delta = chunk.choices[0].delta
                if delta and delta.content:
                    yield delta.content
        else:
            text = groq_generate_sync(prompt)
            yield text
    except Exception as e:
        logger.error(f"Groq API call failed: {e}")
        raise
