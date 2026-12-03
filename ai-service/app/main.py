from datetime import datetime, timezone

from dotenv import load_dotenv

# Load ai-service/.env before anything reads the environment.
load_dotenv()

from fastapi import FastAPI, Request  # noqa: E402
from fastapi.exceptions import RequestValidationError  # noqa: E402
from fastapi.responses import JSONResponse  # noqa: E402

from app.api.image import router as image_router  # noqa: E402
from app.api.job import router as job_router  # noqa: E402
from app.api.qr import router as qr_router  # noqa: E402
from app.api.text import router as text_router  # noqa: E402
from app.api.url import router as url_router  # noqa: E402
from app.security import internal_key_middleware, is_production, startup_warning  # noqa: E402

# The interactive API pages (/docs, /redoc, /openapi.json) are for development only.
_docs = {} if not is_production() else {"docs_url": None, "redoc_url": None, "openapi_url": None}

app = FastAPI(title="CyberRakshak AI Service", version="0.7.0", **_docs)
app.middleware("http")(internal_key_middleware)
app.include_router(text_router)
app.include_router(url_router)
app.include_router(job_router)
app.include_router(qr_router)
app.include_router(image_router)

startup_warning()

if is_production():
    import threading  # noqa: E402

    from app.services.ocr_engine import warm_up  # noqa: E402

    threading.Thread(target=warm_up, name="ocr-warm-up", daemon=True).start()


@app.exception_handler(RequestValidationError)
async def safe_validation_error(request: Request, exc: RequestValidationError):
    """Say which field is wrong, but never echo the submitted content back.
    (The default handler repeats the input, and crashes on some broken Unicode.)"""
    fields = []
    for err in exc.errors():
        loc = [str(x) for x in err.get("loc", []) if x != "body"]
        fields.append({"field": ".".join(loc) or "body", "problem": str(err.get("type", "invalid"))})
    return JSONResponse(status_code=422, content={"detail": "The request was not valid.", "fields": fields[:10]})


@app.get("/api/v1/health")
def health():
    return {
        "status": "ok",
        "service": "cyberrakshak-ai-service",
        "time": datetime.now(timezone.utc).isoformat(),
    }
