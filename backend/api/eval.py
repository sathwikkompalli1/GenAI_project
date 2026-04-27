"""
ConfigPilot AI — Evaluation API Endpoints
Metrics and evaluation dashboard data.
(Stub — full implementation in Phase 4)
"""

from fastapi import APIRouter, Depends
from api.auth import get_current_user
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/eval", tags=["Evaluation"])


@router.get("/metrics")
async def get_metrics(user: dict = Depends(get_current_user)):
    """
    Get query latency, retrieval score distribution, top queries, and error rate.
    Full implementation in Phase 4.
    """
    return {
        "message": "Evaluation metrics will be available in Phase 4.",
        "avg_latency_ms": None,
        "total_queries": 0,
        "retrieval_score_avg": None,
    }
