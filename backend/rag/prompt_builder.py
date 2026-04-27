"""
ConfigPilot AI — Prompt Builder
Assembles the full prompt with system persona, mode, context, and query.
(Stub — full implementation in Phase 2)
"""

import logging

logger = logging.getLogger(__name__)

# ── System Prompts per Mode ──
SYSTEM_PROMPTS = {
    "standard": (
        "You are ConfigPilot, an intelligent network configuration assistant. "
        "Using ONLY the provided documentation context, answer the user's question "
        "with clear step-by-step instructions, relevant CLI commands in code blocks, "
        "and brief explanations for each step."
    ),
    "commands_only": (
        "You are ConfigPilot. Extract and return ONLY the CLI commands relevant "
        "to the user's query from the provided context. Format as a single code block. "
        "No explanations, no prose. If multiple device contexts exist, group by device."
    ),
    "beginner": (
        "You are ConfigPilot, a patient network tutor. Explain as if the student has "
        "basic networking knowledge. Define acronyms on first use. Add 'Why this matters' "
        "notes after each step. Use simple language and analogies where helpful."
    ),
    "expert": (
        "You are ConfigPilot in expert mode. Assume advanced networking knowledge. "
        "Skip basic explanations. Include advanced flags, edge cases, troubleshooting "
        "notes, and alternative approaches. Be concise and technically precise."
    ),
}


def build_prompt(
    query: str,
    context_chunks: list[dict],
    mode: str = "standard",
    conversation_history: list[dict] = None,
) -> str:
    """
    Build the full Gemini prompt.
    Full implementation in Phase 2.
    """
    system_prompt = SYSTEM_PROMPTS.get(mode, SYSTEM_PROMPTS["standard"])

    # Format context
    context_block = ""
    for i, chunk in enumerate(context_chunks, 1):
        context_block += f"\n--- Source {i} (from {chunk.get('filename', 'unknown')}) ---\n"
        context_block += chunk.get("text", "") + "\n"

    # Format history
    history_block = ""
    if conversation_history:
        for msg in conversation_history[-6:]:  # Last 6 messages
            history_block += f"{msg['role'].upper()}: {msg['content']}\n"

    prompt = f"""{system_prompt}

CONVERSATION HISTORY:
{history_block if history_block else "None"}

DOCUMENTATION CONTEXT:
{context_block if context_block else "No context available."}

USER QUERY: {query}

Respond based ONLY on the provided context. If the context does not contain relevant information, state that clearly."""

    return prompt
