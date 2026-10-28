from fastapi import APIRouter

from app.schemas.analysis import TextAnalysisRequest, TextAnalysisResponse
from app.services.text_analyzer import analyze_text

router = APIRouter(prefix="/api/v1/analyze", tags=["analyze"])


@router.post("/text", response_model=TextAnalysisResponse)
def analyze_text_endpoint(payload: TextAnalysisRequest):
    return analyze_text(payload.text)
