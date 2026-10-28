from datetime import datetime, timezone

from fastapi import FastAPI

app = FastAPI(title="CyberRakshak AI Service", version="0.1.0")


@app.get("/api/v1/health")
def health():
    return {
        "status": "ok",
        "service": "cyberrakshak-ai-service",
        "time": datetime.now(timezone.utc).isoformat(),
    }