import io

import pytest
import qrcode
from fastapi.testclient import TestClient
from PIL import Image

from app.main import app
from app.services.qr_analyzer import QrInputError, analyze_qr

client = TestClient(app)


def qr_png(text, box=10, border=4):
    q = qrcode.QRCode(box_size=box, border=border)
    q.add_data(text)
    q.make(fit=True)
    buf = io.BytesIO()
    q.make_image().save(buf, format="PNG")
    return buf.getvalue()


def ids(result):
    return [f.rule_id for f in result.findings]


def test_link_qr_is_checked_with_linkshield():
    r = analyze_qr(qr_png("https://bit.ly/abc123"))
    assert r.decoded[0].kind == "url"
    assert "qr_link:url_shortener" in ids(r)


def test_plain_upi_qr_is_not_called_a_scam():
    r = analyze_qr(qr_png("upi://pay?pa=shopkeeper@okaxis&pn=Sharma%20Store&am=100&cu=INR"))
    assert r.decoded[0].kind == "upi"
    assert r.decoded[0].details["Payee address"] == "shopkeeper@okaxis"
    assert "upi_payment_qr" in ids(r)
    assert r.risk_label == "no_significant_indicators"


def test_payee_is_masked_in_evidence():
    r = analyze_qr(qr_png("upi://pay?pa=shopkeeper@okaxis&pn=Shop&am=100"))
    evidence = " ".join(e for f in r.findings for e in f.evidence)
    assert "shopkeeper" not in evidence


def test_payment_qr_used_to_receive_money_is_high_concern():
    r = analyze_qr(qr_png("upi://pay?pa=x1234@okaxis&pn=Refund&am=5000"), context_receive=True)
    assert "upi_pay_qr_as_receive" in ids(r)
    assert r.risk_label == "high_concern"


def test_dangerous_scheme():
    r = analyze_qr(qr_png("javascript:alert(1)"))
    assert "qr_dangerous_scheme" in ids(r)


def test_text_qr():
    r = analyze_qr(qr_png("Meet at the main gate at 5 pm"))
    assert r.decoded[0].kind == "text"


def test_blank_image_is_unable_to_determine():
    buf = io.BytesIO()
    Image.new("RGB", (300, 300), "white").save(buf, format="PNG")
    r = analyze_qr(buf.getvalue())
    assert r.risk_label == "unable_to_determine"
    assert r.decoded == []


def test_small_jpeg_still_reads():
    q = qrcode.make("https://example.com/pay")
    buf = io.BytesIO()
    q.get_image().resize((160, 160)).convert("RGB").save(buf, format="JPEG", quality=70)
    assert analyze_qr(buf.getvalue()).decoded


def test_qr_on_a_photo_like_background():
    code = Image.open(io.BytesIO(qr_png("https://example.com/x", box=6))).convert("RGB")
    background = Image.new("RGB", (1200, 900), (90, 120, 150))
    background.paste(code, (300, 200))
    buf = io.BytesIO()
    background.save(buf, format="JPEG", quality=80)
    assert analyze_qr(buf.getvalue()).decoded


def test_not_an_image_is_rejected():
    with pytest.raises(QrInputError) as err:
        analyze_qr(b"not an image")
    assert err.value.status == 415


def test_oversized_file_is_rejected():
    with pytest.raises(QrInputError) as err:
        analyze_qr(b"0" * (5 * 1024 * 1024 + 1))
    assert err.value.status == 413


def test_gif_is_rejected():
    buf = io.BytesIO()
    Image.new("RGB", (50, 50)).save(buf, format="GIF")
    with pytest.raises(QrInputError):
        analyze_qr(buf.getvalue())


def test_api_endpoint():
    files = {"image": ("q.png", qr_png("upi://pay?pa=a1b2@okaxis"), "image/png")}
    r = client.post("/api/v1/analyze/qr", files=files, data={"context_receive": "true"})
    assert r.status_code == 200
    assert r.json()["analysis_type"] == "qr"
    assert r.json()["risk_label"] == "high_concern"


def test_api_rejects_bad_file():
    r = client.post("/api/v1/analyze/qr", files={"image": ("q.png", b"nope", "image/png")})
    assert r.status_code == 415
