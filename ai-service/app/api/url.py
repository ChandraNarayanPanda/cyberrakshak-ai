from fastapi import APIRouter

from app.schemas.analysis import UrlAnalysisResponseV2, UrlCheckRequest
from app.services.url_check import analyze_url_with_reputation

router = APIRouter(prefix="/api/v1/analyze", tags=["analyze"])


@router.post("/url", response_model=UrlAnalysisResponseV2)
def analyze_url_endpoint(payload: UrlCheckRequest):
    return analyze_url_with_reputation(payload.url, payload.check_reputation)
