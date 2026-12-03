import importlib

from fastapi.testclient import TestClient

import app.main as main_module

KEY = "test-key-" + "x" * 40
SAMPLE = {"text": "Hello, are we meeting tomorrow?"}


def client():
    return TestClient(main_module.app)


def test_health_is_open_without_key(monkeypatch):
    monkeypatch.setenv("AI_INTERNAL_KEY", KEY)
    res = client().get("/api/v1/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_missing_key_is_rejected(monkeypatch):
    monkeypatch.setenv("AI_INTERNAL_KEY", KEY)
    res = client().post("/api/v1/analyze/text", json=SAMPLE)
    assert res.status_code == 401


def test_wrong_key_is_rejected(monkeypatch):
    monkeypatch.setenv("AI_INTERNAL_KEY", KEY)
    res = client().post("/api/v1/analyze/text", json=SAMPLE, headers={"X-Internal-Key": "wrong"})
    assert res.status_code == 401


def test_correct_key_is_accepted(monkeypatch):
    monkeypatch.setenv("AI_INTERNAL_KEY", KEY)
    res = client().post("/api/v1/analyze/text", json=SAMPLE, headers={"X-Internal-Key": KEY})
    assert res.status_code == 200
    assert "risk_label" in res.json()


def test_upload_endpoints_also_need_key(monkeypatch):
    monkeypatch.setenv("AI_INTERNAL_KEY", KEY)
    files = {"image": ("x.png", b"not an image", "image/png")}
    assert client().post("/api/v1/analyze/qr", files=files).status_code == 401
    assert client().post("/api/v1/analyze/image", files=files).status_code == 401


def test_production_without_key_refuses_everything(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    res = client().post("/api/v1/analyze/text", json=SAMPLE)
    assert res.status_code == 503


def test_production_with_short_key_refuses(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("AI_INTERNAL_KEY", "short")
    res = client().post("/api/v1/analyze/text", json=SAMPLE, headers={"X-Internal-Key": "short"})
    assert res.status_code == 503


def test_docs_disabled_in_production(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("AI_INTERNAL_KEY", KEY)
    prod = importlib.reload(main_module)
    try:
        c = TestClient(prod.app)
        for path in ("/docs", "/redoc", "/openapi.json"):
            assert c.get(path, headers={"X-Internal-Key": KEY}).status_code == 404
    finally:
        monkeypatch.delenv("APP_ENV")
        importlib.reload(main_module)


def test_docs_available_in_development():
    res = client().get("/docs")
    assert res.status_code == 200
