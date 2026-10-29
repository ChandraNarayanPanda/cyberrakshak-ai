from fastapi.testclient import TestClient

from app.main import app
from app.services.text_analyzer import analyze_text

client = TestClient(app)


def ids(result):
    return [f.rule_id for f in result.findings]


def test_otp_request_is_detected():
    result = analyze_text("Please share your OTP to receive your refund today.")
    assert "credential_request" in ids(result)


def test_bank_warning_not_flagged():
    result = analyze_text("Your OTP is 482913. Do not share it with anyone.")
    assert "credential_request" not in ids(result)
    assert result.risk_label == "no_significant_indicators"


def test_never_share_warning_not_flagged():
    result = analyze_text("Our bank will never ask you to share your OTP or PIN.")
    assert "credential_request" not in ids(result)


def test_single_rule_is_only_caution():
    result = analyze_text("Join our company and pay the registration fee today.")
    assert ids(result) == ["upfront_fee"]
    assert result.risk_label == "caution"


def test_multiple_rules_give_high_concern():
    result = analyze_text(
        "Pay a registration fee of Rs 999 immediately and share your OTP to confirm your job."
    )
    assert result.risk_label == "high_concern"


def test_normal_message_has_no_findings():
    result = analyze_text("Hi, are we still meeting for lunch at 1 pm tomorrow?")
    assert result.findings == []
    assert result.risk_label == "no_significant_indicators"


def test_short_text_is_unable_to_determine():
    assert analyze_text("hello").risk_label == "unable_to_determine"


def test_numbers_are_redacted_in_evidence():
    result = analyze_text("Earn Rs 50000 per day from home, no experience needed at all.")
    evidence = " ".join(e for f in result.findings for e in f.evidence)
    assert "50000" not in evidence


def test_api_endpoint_works():
    r = client.post("/api/v1/analyze/text", json={"text": "Install AnyDesk now so we can fix your bank account."})
    assert r.status_code == 200
    body = r.json()
    assert body["risk_label"] in {"caution", "high_concern"}
    assert "limitations" in body


def test_api_rejects_empty_text():
    r = client.post("/api/v1/analyze/text", json={"text": ""})
    assert r.status_code == 422


def test_link_inside_message_is_checked():
    result = analyze_text("Please verify here: https://paypa1-secure-login.xyz/verify")
    assert any(f.rule_id.startswith("link:") for f in result.findings)
    assert result.risk_label in {"caution", "high_concern"}


def test_message_with_safe_looking_link_not_flagged():
    result = analyze_text("Lunch menu is at https://www.paypal.com/ today, see you at one.")
    assert not any(f.rule_id == "link:brand_impersonation" for f in result.findings)
