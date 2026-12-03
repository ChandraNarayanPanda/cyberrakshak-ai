"""Shared-key check between the backend and this AI service.

Only the backend should call the analyzers. The backend sends the key in the
X-Internal-Key header. The health endpoint stays open (it returns no data)
so hosting platforms can check that the service is running.
"""

import hmac
import logging
import os

from fastapi import Request
from fastapi.responses import JSONResponse

logger = logging.getLogger("cyberrakshak.security")

HEADER = "X-Internal-Key"
OPEN_PATHS = {"/api/v1/health"}
MIN_KEY_LENGTH = 32


def is_production() -> bool:
    return os.getenv("APP_ENV", "development").strip().lower() == "production"


def configured_key() -> str:
    return os.getenv("AI_INTERNAL_KEY", "").strip()


def key_is_usable(key: str) -> bool:
    return len(key) >= MIN_KEY_LENGTH


async def internal_key_middleware(request: Request, call_next):
    if request.url.path in OPEN_PATHS:
        return await call_next(request)

    key = configured_key()

    if not key_is_usable(key):
        if is_production():
            # Fail closed: a production server without a key answers nothing.
            return JSONResponse(status_code=503, content={"detail": "Service is not configured."})
        # Development without a key: allowed, but warned about at startup.
        return await call_next(request)

    sent = request.headers.get(HEADER, "")
    if not hmac.compare_digest(sent.encode("utf-8"), key.encode("utf-8")):
        return JSONResponse(status_code=401, content={"detail": "Unauthorized."})

    return await call_next(request)


def startup_warning() -> None:
    key = configured_key()
    if key_is_usable(key):
        return
    if is_production():
        logger.error("AI_INTERNAL_KEY is missing or shorter than %d characters. All analysis requests will be refused.", MIN_KEY_LENGTH)
    else:
        logger.warning("AI_INTERNAL_KEY is not set (development mode). Anyone who can reach this port can call the analyzers.")
