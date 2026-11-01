from datetime import datetime, timezone

from dotenv import load_dotenv
from fastapi import FastAPI

from app.api.image import router as image_router
from app.api.job import router as job_router
from app.api.qr import router as qr_router
from app.api.text import router as text_router
from app.api.url import router as url_router

load_dotenv()

app = FastAPI(title="CyberRakshak AI Service", version="0.7.0")
app.include_router(text_router)
app.include_router(url_router)
app.include_router(job_router)
app.include_router(qr_router)
app.include_router(image_router)


@app.get("/api/v1/health")
def health():
    return {
        "status": "ok",
        "service": "cyberrakshak-ai-service",
        "time": datetime.now(timezone.utc).isoformat(),
    }
