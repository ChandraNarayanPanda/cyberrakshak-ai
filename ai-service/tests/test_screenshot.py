import io

import pytest
from fastapi.testclient import TestClient
from PIL import Image, ImageDraw, ImageFont

from app.main import app
from app.services.qr_analyzer import QrInputError
from app.services.redact import redact
from app.services.screenshot_analyzer import analyze_screenshot

client = TestClient(app)


def render(lines, size=30, bg=(245, 245, 245), fg=(20, 20, 20)):
    font = ImageFont.load_default(size=size)
    img = Image.new("RGB", (1100, 70 + int(size * 1.9) * len(lines)), bg)
    d = ImageDraw.Draw(img)
    for i, line in enumerate(lines):
        d.text((30, 30 + int(size * 1.9) * i), line, fill=fg, font=font)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def ids(r):
    return [f.rule_id for f in r.findings]


def test_scam_screenshot_is_read_and_flagged():
    r = analyze_screenshot(render([
        "Congratulations! You are selected for Data Entry Intern.",
        "Pay registration fee Rs 999 to confirm your seat.",
        "Share your OTP to verify your account.",
    ]))
    assert "registration fee" in r.extracted_text.lower()
    assert r.ocr.lines >= 3
    assert "upfront_fee" in ids(r)
    assert r.risk_label in {"caution", "high_concern"}


def test_normal_chat_has_no_findings():
    r = analyze_screenshot(render(["Hi, are we still meeting for lunch tomorrow at one?", "Yes, see you at the cafe near college."]))
    assert r.findings == []
    assert r.risk_label == "no_significant_indicators"
    assert r.ocr.confidence > 0.6


def test_blank_image_is_unable_to_determine():
    buf = io.BytesIO()
    Image.new("RGB", (400, 300), "white").save(buf, format="PNG")
    r = analyze_screenshot(buf.getvalue())
    assert r.risk_label == "unable_to_determine"


def test_not_an_image_is_rejected():
    with pytest.raises(QrInputError) as err:
        analyze_screenshot(b"not an image")
    assert err.value.status == 415


def test_sensitive_numbers_are_hidden():
    text = redact("Card 4111 1111 1111 1111, Aadhaar 1234 5678 9012, PAN ABCDE1234F, your OTP is 482913, call 9876543210")
    assert "4111" not in text and "5678" not in text and "ABCDE1234F" not in text
    assert "482913" not in text and "9876543210" not in text
    assert "OTP is ******" in text


def test_links_and_amounts_are_kept():
    text = redact("Pay Rs 999 at https://bit.ly/abc123 or mail hr@example.com")
    assert "Rs 999" in text and "https://bit.ly/abc123" in text and "hr@example.com" in text


def test_api_endpoint():
    png = render(["Pay registration fee Rs 999 to confirm your seat today."])
    r = client.post("/api/v1/analyze/image", files={"image": ("s.png", png, "image/png")})
    assert r.status_code == 200
    body = r.json()
    assert body["analysis_type"] == "screenshot"
    assert "extracted_text" in body and "ocr" in body


def test_api_rejects_bad_file():
    r = client.post("/api/v1/analyze/image", files={"image": ("s.png", b"nope", "image/png")})
    assert r.status_code == 415


def test_ocr_warm_up_loads_the_engine_once():
    from app.services import ocr_engine

    ocr_engine.warm_up()
    first = ocr_engine._engine
    assert first is not None
    ocr_engine.warm_up()
    assert ocr_engine._engine is first
