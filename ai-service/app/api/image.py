from fastapi import APIRouter, File, HTTPException, UploadFile
from starlette.concurrency import run_in_threadpool

from app.schemas.analysis import ScreenshotAnalysisResponse
from app.services.ocr_engine import OcrUnavailable
from app.services.qr_analyzer import MAX_BYTES, QrInputError
from app.services.screenshot_analyzer import analyze_screenshot

router = APIRouter(prefix="/api/v1/analyze", tags=["analyze"])


@router.post("/image", response_model=ScreenshotAnalysisResponse)
async def analyze_image_endpoint(image: UploadFile = File(...)):
    data = await image.read(MAX_BYTES + 1)
    try:
        return await run_in_threadpool(analyze_screenshot, data)
    except QrInputError as err:
        raise HTTPException(status_code=err.status, detail=err.message)
    except OcrUnavailable as err:
        raise HTTPException(status_code=503, detail=str(err))
