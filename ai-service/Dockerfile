# CyberRakshak AI service (FastAPI + OpenCV + RapidOCR/ONNX Runtime).
# Build:  docker build -t cyberrakshak-ai ./ai-service
# Run:    docker run --rm -p 8000:8000 -e AI_INTERNAL_KEY=<same as backend> cyberrakshak-ai
# Needs about 1 GB of RAM (OpenCV + ONNX Runtime + OCR models).

# python:3.13-slim, pinned by digest so every build uses the same base.
# Update the digest from time to time to get security fixes (see docs/deployment.md).
FROM python:3.13-slim@sha256:168d3a5d10f2152f8e8d77b6843ac82c22a846cfefeef7afdf9aa630404e82a7

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    APP_ENV=production \
    PORT=8000

# libgomp1: OpenMP runtime needed by ONNX Runtime.
RUN apt-get update \
    && apt-get install -y --no-install-recommends libgomp1 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /srv

# Exact versions and hashes only. --no-deps: install exactly this list (it deliberately
# leaves out opencv-python, because opencv-python-headless provides cv2).
COPY requirements.txt .
RUN pip install --no-deps --require-hashes -r requirements.txt

# Run as an unprivileged user. The code is owned by root, so the app cannot change it.
RUN useradd --system --uid 10001 --no-create-home --shell /usr/sbin/nologin app
COPY app ./app
USER app

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD ["python", "-c", "import os, urllib.request; urllib.request.urlopen('http://127.0.0.1:%s/api/v1/health' % os.environ.get('PORT', '8000'), timeout=4)"]

# One worker keeps memory low. No access log: request paths are logged by the backend.
CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port \"${PORT}\" --workers 1 --no-server-header --no-access-log"]
