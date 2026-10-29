from fastapi.testclient import TestClient

from app.main import app
from app.services.url_analyzer import analyze_url

client = TestClient(app)


def ids(result):
    return [f.rule_id for f in result.findings]


def test_ip_address_link():
    assert "ip_host" in ids(analyze_url("http://192.168.1.5/login"))


def test_shortener_is_caution():
    result = analyze_url("https://bit.ly/abc123")
    assert "url_shortener" in ids(result)
    assert result.risk_label == "caution"


def test_lookalike_brand_is_high_concern():
    result = analyze_url("https://paypa1-secure-login.xyz/verify")
    assert "brand_impersonation" in ids(result)
    assert result.risk_label == "high_concern"


def test_brand_without_scheme():
    assert "brand_impersonation" in ids(analyze_url("sbi-kyc-update.top/login"))


def test_official_domain_is_not_flagged_as_impersonation():
    result = analyze_url("https://www.paypal.com/signin")
    assert "brand_impersonation" not in ids(result)
    assert result.risk_label == "no_significant_indicators"


def test_at_sign_trick():
    assert "userinfo_trick" in ids(analyze_url("https://www.paypal.com@evil.example/login"))


def test_https_is_never_called_safe():
    result = analyze_url("https://example.com")
    assert result.risk_label == "no_significant_indicators"
    assert any("https" in item.lower() for item in result.not_verified)


def test_javascript_link_is_unable_to_determine():
    assert analyze_url("javascript:alert(1)").risk_label == "unable_to_determine"


def test_text_with_spaces_is_unable_to_determine():
    assert analyze_url("this is not a link").risk_label == "unable_to_determine"


def test_api_endpoint_works():
    r = client.post("/api/v1/analyze/url", json={"url": "https://bit.ly/abc123"})
    assert r.status_code == 200
    assert r.json()["analysis_type"] == "url"


def test_api_rejects_empty_url():
    r = client.post("/api/v1/analyze/url", json={"url": ""})
    assert r.status_code == 422
