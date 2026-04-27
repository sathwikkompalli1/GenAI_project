"""
ConfigPilot AI — Configuration Validator Service
Uses Groq LLM to validate network configuration snippets.
"""

import logging
from services.groq_llm import groq_generate_sync

logger = logging.getLogger(__name__)

VALIDATOR_PROMPT = """You are a network configuration auditor. The user has provided the following
configuration snippet. Analyze it for:
1. Syntax errors (wrong command syntax for the detected platform)
2. Logic errors (contradictory settings, missing required commands)
3. Security misconfigurations (e.g., no auth on OSPF, plain-text passwords)
4. Missing best-practice commands

Respond in EXACTLY this JSON format (no markdown fences):
{{
  "errors": ["error1", "error2"],
  "warnings": ["warning1"],
  "suggestions": ["suggestion1"],
  "corrected_config": "the corrected config here"
}}

If there are no items for a category, use an empty list [].

Config to validate:
{config_text}"""


async def validate_config(config_text: str) -> dict:
    """
    Validate a network configuration snippet using Groq LLM.

    Args:
        config_text: Raw CLI configuration text to validate.

    Returns:
        Dict with errors, warnings, suggestions, and corrected config.
    """
    if not config_text or not config_text.strip():
        return {
            "errors": ["No configuration text provided."],
            "warnings": [],
            "suggestions": [],
            "corrected_config": "",
        }

    try:
        prompt = VALIDATOR_PROMPT.format(config_text=config_text)
        text = groq_generate_sync(prompt).strip()

        # Try to parse as JSON
        import json
        # Strip markdown code fences if present
        if text.startswith("```"):
            text = text.split("\n", 1)[1] if "\n" in text else text[3:]
            if text.endswith("```"):
                text = text[:-3]
            text = text.strip()

        result = json.loads(text)
        logger.info("Config validation completed successfully.")
        return {
            "errors": result.get("errors", []),
            "warnings": result.get("warnings", []),
            "suggestions": result.get("suggestions", []),
            "corrected_config": result.get("corrected_config", config_text),
        }

    except Exception as e:
        logger.error(f"Config validation failed: {e}")
        return {
            "errors": [],
            "warnings": [],
            "suggestions": [f"Automated validation encountered an error: {str(e)}"],
            "corrected_config": config_text,
        }
