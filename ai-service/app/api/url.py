from fastapi import APIRouter

from app.schemas.analysis import UrlAnalysisRequest, UrlAnalysisResponse
from app.services.url_analyzer import analyze_url

router = APIRouter(prefix="/api/v1/analyze", tags=["analyze"])


@router.post("/url", response_model=UrlAnalysisResponse)
def analyze_url_endpoint(payload: UrlAnalysisRequest):
    return analyze_url(payload.url)
