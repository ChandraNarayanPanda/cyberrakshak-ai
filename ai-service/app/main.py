from datetime import datetime, timezone

from fastapi import FastAPI

from app.api.text import router as text_router

app = FastAPI(title="CyberRakshak AI Service", version="0.2.0")
app.include_router(text_router)


@app.get("/api/v1/health")
def health():
    return {
        "status": "ok",
        "service": "cyberrakshak-ai-service",
        "time": datetime.now(timezone.utc).isoformat(),
    }
