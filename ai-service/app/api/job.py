from fastapi import APIRouter

from app.schemas.analysis import JobAnalysisRequest, JobAnalysisResponse
from app.services.job_analyzer import analyze_job

router = APIRouter(prefix="/api/v1/analyze", tags=["analyze"])


@router.post("/job-offer", response_model=JobAnalysisResponse)
def analyze_job_endpoint(payload: JobAnalysisRequest):
    return analyze_job(payload)
