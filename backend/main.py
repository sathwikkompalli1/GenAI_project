"""
ConfigPilot AI — FastAPI Application Entry Point
Configures CORS, mounts API routers, sets up logging.
"""

import os
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from config import get_settings

# ── Configure logging ──
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s │ %(name)-25s │ %(levelname)-7s │ %(message)s",
    datefmt="%H:%M:%S",
)
logger = logging.getLogger("configpilot")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events."""
    settings = get_settings()

    # Ensure FAISS index directory exists
    os.makedirs(settings.faiss_index_dir, exist_ok=True)
    os.makedirs("./uploads", exist_ok=True)

    logger.info("╔══════════════════════════════════════════╗")
    logger.info("║   ConfigPilot AI — Backend Starting      ║")
    logger.info("╚══════════════════════════════════════════╝")
    logger.info(f"FAISS index dir: {settings.faiss_index_dir}")
    logger.info(f"Max file size: {settings.max_file_size_mb}MB")
    logger.info(f"Top-K retrieval: {settings.top_k_retrieval}")

    yield  # App runs here

    logger.info("ConfigPilot AI backend shutting down.")


# ── Create FastAPI App ──
app = FastAPI(
    title="ConfigPilot AI",
    description="Network Configuration Intelligence Platform — RAG-powered assistant for networking students and engineers.",
    version="1.0.0",
    lifespan=lifespan,
)

# ── CORS Middleware ──
settings = get_settings()
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.frontend_url,
        "http://localhost:5173",
        "http://localhost:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Mount API Routers ──
from api.auth import router as auth_router
from api.documents import router as documents_router
from api.chat import router as chat_router
from api.sessions import router as sessions_router
from api.eval import router as eval_router

app.include_router(auth_router)
app.include_router(documents_router)
app.include_router(chat_router)
app.include_router(sessions_router)
app.include_router(eval_router)


# ── Health Check ──
@app.get("/", tags=["Health"])
async def health_check():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "service": "ConfigPilot AI Backend",
        "version": "1.0.0",
    }


@app.get("/api/health", tags=["Health"])
async def api_health():
    """API health check with component status."""
    return {
        "status": "healthy",
        "components": {
            "api": "operational",
            "faiss": "operational",
            "auth": "configured",
            "database": "configured",
        },
    }
