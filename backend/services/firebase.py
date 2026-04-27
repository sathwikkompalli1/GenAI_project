"""
ConfigPilot AI — Firebase Admin SDK Integration
Handles Firebase initialization and ID token verification.
"""

import firebase_admin
from firebase_admin import credentials, auth
from config import get_settings
import logging

logger = logging.getLogger(__name__)

_firebase_app = None


def _init_firebase():
    """Initialize Firebase Admin SDK (idempotent)."""
    global _firebase_app
    if _firebase_app is not None:
        return _firebase_app

    settings = get_settings()
    try:
        cred = credentials.Certificate(settings.firebase_credentials_file)
        _firebase_app = firebase_admin.initialize_app(cred)
        logger.info("Firebase Admin SDK initialized successfully.")
        return _firebase_app
    except Exception as e:
        logger.error(f"Failed to initialize Firebase Admin SDK: {e}")
        raise


def verify_firebase_token(id_token: str) -> dict:
    """
    Verify a Firebase ID token and return the decoded claims.

    Args:
        id_token: The Firebase ID token string from the client.

    Returns:
        Decoded token dict with uid, email, name, etc.

    Raises:
        ValueError: If the token is invalid or expired.
    """
    _init_firebase()
    try:
        # clock_skew_seconds: tolerate up to 60s drift between local clock
        # and Google's servers (Windows clocks can be off by 30-60s).
        decoded_token = auth.verify_id_token(id_token, clock_skew_seconds=60)
        logger.info(f"Token verified for UID: {decoded_token.get('uid')}")
        return decoded_token
    except auth.InvalidIdTokenError as e:
        logger.warning(f"Invalid Firebase ID token: {e}")
        raise ValueError("Invalid Firebase ID token.")
    except auth.ExpiredIdTokenError:
        logger.warning("Firebase ID token has expired.")
        raise ValueError("Firebase ID token has expired.")
    except auth.RevokedIdTokenError:
        logger.warning("Firebase ID token has been revoked.")
        raise ValueError("Firebase ID token has been revoked.")
    except Exception as e:
        logger.error(f"Firebase token verification failed: {e}")
        raise ValueError(f"Token verification failed: {str(e)}")
