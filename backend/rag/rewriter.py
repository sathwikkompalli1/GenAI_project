"""
ConfigPilot AI — Query Rewriter
Uses Groq LLM to expand vague/ambiguous queries into precise technical questions.
"""

import logging
from services.groq_llm import groq_generate_sync

logger = logging.getLogger(__name__)

REWRITE_PROMPT = """You are a network configuration expert. A student has asked the following query.
If the query is vague, incomplete, or contains informal language, rewrite it as
a precise technical question suitable for searching network configuration documentation.
If the query is already precise, return it unchanged.
Return ONLY the rewritten query, nothing else.

Original query: {query}"""


async def rewrite_query(query: str) -> str:
    """
    Rewrite a user query for better retrieval using Groq LLM.

    Short, already-precise queries are passed through unchanged.
    Vague or conversational queries are rewritten into precise
    technical questions that produce better embedding matches.

    Args:
        query: The raw user query.

    Returns:
        The rewritten (or original) query string.
    """
    # Skip rewriting for short / already precise queries
    if len(query.strip()) < 10:
        return query.strip()

    try:
        prompt = REWRITE_PROMPT.format(query=query)
        rewritten = groq_generate_sync(prompt).strip()

        # Sanity check — if Groq returned something too long or empty, use original
        if not rewritten or len(rewritten) > 500:
            logger.warning("Rewriter returned invalid result — using original query.")
            return query.strip()

        logger.info(f"Query rewritten: '{query[:50]}...' → '{rewritten[:50]}...'")
        return rewritten

    except Exception as e:
        logger.warning(f"Query rewriting failed (using original): {e}")
        return query.strip()
