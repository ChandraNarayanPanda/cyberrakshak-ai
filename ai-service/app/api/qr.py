from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from app.schemas.analysis import QrAnalysisResponse
from app.services.qr_analyzer import MAX_BYTES, QrInputError, analyze_qr

router = APIRouter(prefix="/api/v1/analyze", tags=["analyze"])


@router.post("/qr", response_model=QrAnalysisResponse)
async def analyze_qr_endpoint(image: UploadFile = File(...), context_receive: bool = Form(False)):
    data = await image.read(MAX_BYTES + 1)
    try:
        return analyze_qr(data, context_receive)
    except QrInputError as err:
        raise HTTPException(status_code=err.status, detail=err.message)
