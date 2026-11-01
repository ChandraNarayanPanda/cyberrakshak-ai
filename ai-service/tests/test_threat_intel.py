import json

import httpx
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.schemas.analysis import Reputation
from app.services import threat_intel
from app.services.url_check import analyze_url_with_reputation

client = TestClient(app)
FAKE_KEY = "TEST-KEY-123"


@pytest.fixture(autouse=True)
def clean(monkeypatch):
    threat_intel._cache.clear()
    monkeypatch.setenv("GOOGLE_SAFE_BROWSING_KEY", FAKE_KEY)


def mock_client(handler):
    return httpx.Client(transport=httpx.MockTransport(handler))


def test_no_key_means_not_configured(monkeypatch):
    monkeypatch.delenv("GOOGLE_SAFE_BROWSING_KEY", raising=False)
    assert threat_intel.check_safe_browsing("https://example.com").status == "not_configured"


def test_match_is_read_and_request_is_correct():
    seen = {}

    def handler(request):
        seen["key"] = request.url.params.get("key")
        seen["body"] = json.loads(request.content)
        return httpx.Response(200, json={"matches": [{"threatType": "SOCIAL_ENGINEERING", "platformType": "ANY_PLATFORM", "threatEntryType": "URL", "threat": {"url": "http://bad.example/"}, "cacheDuration": "300.000s"}]})

    rep = threat_intel.check_safe_browsing("bad.example/login", mock_client(handler))
    assert rep.status == "match" and rep.threat_types == ["SOCIAL_ENGINEERING"]
    assert seen["key"] == FAKE_KEY
    assert seen["body"]["threatInfo"]["threatEntries"] == [{"url": "http://bad.example/login"}]
    assert "SOCIAL_ENGINEERING" in seen["body"]["threatInfo"]["threatTypes"]


def test_empty_object_means_no_match():
    rep = threat_intel.check_safe_browsing("https://example.com", mock_client(lambda r: httpx.Response(200, json={})))
    assert rep.status == "no_match"


def test_bad_key_is_unavailable_and_never_leaks_the_key():
    rep = threat_intel.check_safe_browsing("https://example.com", mock_client(lambda r: httpx.Response(403, json={"error": {"message": "x"}})))
    assert rep.status == "unavailable" and FAKE_KEY not in rep.detail


def test_quota_exhausted_is_rate_limited():
    assert threat_intel.check_safe_browsing("https://example.com", mock_client(lambda r: httpx.Response(429))).status == "rate_limited"


def test_timeout_is_unavailable():
    def handler(request):
        raise httpx.ReadTimeout("slow", request=request)

    assert threat_intel.check_safe_browsing("https://example.com", mock_client(handler)).status == "unavailable"


def test_second_call_uses_the_short_cache():
    calls = []

    def handler(request):
        calls.append(1)
        return httpx.Response(200, json={})

    c = mock_client(handler)
    threat_intel.check_safe_browsing("https://example.com", c)
    threat_intel.check_safe_browsing("https://example.com", c)
    assert len(calls) == 1


def rep(status, **kw):
    return Reputation(provider="Google Safe Browsing", status=status, checked_at="2026-11-02T00:00:00+00:00", detail=kw.pop("detail", "x"), **kw)


def test_match_sets_flagged_label_with_qualified_wording():
    r = analyze_url_with_reputation("https://example.com/login", True, lambda u: rep("match", threat_types=["MALWARE"]))
    assert r.risk_label == "flagged_unsafe"
    assert r.findings[0].source == "google-safe-browsing"
    assert "possibly" in r.summary.lower() and "possibly" in r.findings[0].title.lower()


def test_no_match_never_lowers_or_clears_risk():
    r = analyze_url_with_reputation("https://bit.ly/abc123", True, lambda u: rep("no_match"))
    assert r.risk_label == "caution"
    assert any("does not mean it is safe" in n for n in r.not_verified)


def test_service_failure_never_looks_safe():
    r = analyze_url_with_reputation("https://example.com", True, lambda u: rep("unavailable", detail="could not be reached"))
    assert r.risk_label == "no_significant_indicators"
    assert any("not performed" in n for n in r.not_verified)
    assert r.reputation.status == "unavailable"


def test_not_requested_keeps_original_notice():
    r = analyze_url_with_reputation("https://example.com", False)
    assert r.reputation is None
    assert any("not checked against Google Safe Browsing" in n for n in r.not_verified)


def test_bad_address_is_skipped():
    r = analyze_url_with_reputation("this is not a link", True, lambda u: pytest.fail("must not be called"))
    assert r.reputation.status == "skipped" and r.risk_label == "unable_to_determine"


def test_endpoint_without_consent_makes_no_call(monkeypatch):
    monkeypatch.setattr(threat_intel, "check_safe_browsing", lambda u: pytest.fail("must not be called"))
    r = client.post("/api/v1/analyze/url", json={"url": "https://example.com"})
    assert r.status_code == 200 and r.json()["reputation"] is None


def test_endpoint_with_consent(monkeypatch):
    monkeypatch.setattr(threat_intel, "check_safe_browsing", lambda u: rep("match", threat_types=["SOCIAL_ENGINEERING"]))
    r = client.post("/api/v1/analyze/url", json={"url": "https://example.com", "check_reputation": True})
    assert r.status_code == 200
    assert r.json()["risk_label"] == "flagged_unsafe"
    assert r.json()["reputation"]["status"] == "match"
