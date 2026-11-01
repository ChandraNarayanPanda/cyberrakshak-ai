import io
import re
from datetime import datetime, timezone
from urllib.parse import parse_qs, urlsplit

import cv2
import numpy as np
from PIL import Image, UnidentifiedImageError

from app.schemas.analysis import DecodedItem, Finding, QrAnalysisResponse
from app.services.text_analyzer import SEVERITY_ORDER, SEVERITY_WEIGHT, analyze_text
from app.services.url_analyzer import analyze_url

QR_RULESET_VERSION = "qr-rules-0.1.0"
MAX_BYTES = 5 * 1024 * 1024
MAX_PIXELS = 25_000_000
MAX_CODES = 5
ALLOWED_FORMATS = {"PNG", "JPEG", "WEBP"}

Image.MAX_IMAGE_PIXELS = MAX_PIXELS * 2

UPI_ID_RE = re.compile(r"^[A-Za-z0-9._\-]{2,256}@[A-Za-z][A-Za-z0-9]{1,63}$")
BARE_URL_RE = re.compile(r"^(?:www\.)?[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+(?:[/?#]\S*)?$")

DANGEROUS = ("javascript:", "data:", "file:", "vbscript:", "intent:", "blob:")
ACTIONS = ("tel:", "sms:", "smsto:", "mailto:")
CRYPTO = ("bitcoin:", "ethereum:", "litecoin:", "monero:")

LIMITATIONS = (
    "This check reads the QR code in your image and inspects what it contains. It does not open links, "
    "does not contact any bank, and cannot tell who owns a payment address. It can miss dangerous codes "
    "and flag harmless ones. 'No significant indicators found' does NOT mean a QR code is safe."
)

NOT_VERIFIED = [
    "Links inside the QR code were not opened and were not checked against any threat-intelligence service.",
    "The owner of any payment address (UPI ID) was not verified.",
    "Whether the QR sticker or poster was tampered with (for example a fake sticker placed over a real one) cannot be seen from a photo.",
]


class QrInputError(Exception):
    def __init__(self, message: str, status: int = 400):
        super().__init__(message)
        self.message = message
        self.status = status


def _f(rule_id, title, category, severity, evidence, explanation, advice, source="qr-rules"):
    return Finding(rule_id=rule_id, title=title, category=category, severity=severity,
                   evidence=evidence, explanation=explanation, advice=advice, source=source)


def _load(data: bytes) -> np.ndarray:
    if not data:
        raise QrInputError("The image is empty.")
    if len(data) > MAX_BYTES:
        raise QrInputError("The image is larger than 5 MB.", 413)
    try:
        img = Image.open(io.BytesIO(data))
        fmt = img.format
        width, height = img.size
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError):
        raise QrInputError("This file could not be read as an image.", 415)
    if fmt not in ALLOWED_FORMATS:
        raise QrInputError("Only PNG, JPEG or WEBP images are supported.", 415)
    if width * height > MAX_PIXELS:
        raise QrInputError("The image has too many pixels. Please use a smaller photo or screenshot.", 413)
    try:
        return np.asarray(img.convert("RGB"))
    except (OSError, ValueError, Image.DecompressionBombError):
        raise QrInputError("This image looks damaged and could not be read.")


def _variants(rgb: np.ndarray):
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    yield gray
    padded = cv2.copyMakeBorder(gray, 40, 40, 40, 40, cv2.BORDER_CONSTANT, value=255)
    yield padded
    longest = max(gray.shape)
    if longest < 900:
        yield cv2.resize(padded, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
    elif longest > 2400:
        scale = 2000 / longest
        yield cv2.resize(padded, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
    _, otsu = cv2.threshold(padded, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    yield otsu
    yield cv2.adaptiveThreshold(padded, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 31, 10)


def _decode(rgb: np.ndarray) -> list[str]:
    detector = cv2.QRCodeDetector()
    found: list[str] = []
    for variant in _variants(rgb):
        values: list[str] = []
        try:
            result = detector.detectAndDecodeMulti(variant)
            if result[0] and result[1] is not None:
                values = [v for v in result[1] if v]
        except cv2.error:
            values = []
        if not values:
            try:
                single = detector.detectAndDecode(variant)[0]
                values = [single] if single else []
            except cv2.error:
                values = []
        for v in values:
            if v not in found:
                found.append(v)
        if found:
            break
    return found[:MAX_CODES]


def _mask_upi(pa: str) -> str:
    name, _, handle = pa.partition("@")
    return name[:2] + "****" + ("@" + handle if handle else "")


def _handle_upi(payload: str, context_receive: bool):
    parts = urlsplit(payload)
    action = parts.netloc.lower()
    q = {k.lower(): v[0] for k, v in parse_qs(parts.query).items() if v}
    pa, pn, am = q.get("pa", ""), q.get("pn", ""), q.get("am", "")
    cu = (q.get("cu") or "INR").upper()
    details = {"Payee address": pa or "(missing)"}
    if pn:
        details["Payee name"] = pn[:80]
    if am:
        details["Amount"] = f"{cu} {am[:20]}"
    if q.get("tn"):
        details["Note"] = q["tn"][:80]

    findings: list[Finding] = []
    masked = _mask_upi(pa) if pa else "(no payee)"
    if action == "mandate":
        findings.append(_f("upi_mandate", "Sets up a recurring automatic payment", "payment_scam", "medium",
                           ["UPI mandate request"],
                           "A mandate lets someone take money from your account repeatedly. Most scans you do should be one-time payments.",
                           "Do not approve a mandate unless you knowingly set up a subscription yourself."))
    if pa and not UPI_ID_RE.match(pa):
        findings.append(_f("upi_bad_payee", "The payment address looks malformed", "payment_scam", "medium",
                           [masked], "A real UPI address looks like name@bank. This one does not.",
                           "Do not pay. Ask for a fresh QR from the person or shop in person."))
    if cu != "INR":
        findings.append(_f("upi_currency", "The payment is not in Indian rupees", "payment_scam", "medium",
                           [f"currency {cu}"], "UPI payments within India use INR.", "Do not approve it."))
    if context_receive:
        findings.append(_f("upi_pay_qr_as_receive", "A payment QR is being used to 'receive' money", "payment_scam", "high",
                           ["UPI payment QR", masked],
                           "This QR code is a request to PAY money. Scanning it and approving it always sends money out of your account. You never need to scan anything or enter a PIN to receive money.",
                           "Do not scan or approve. If someone says you will receive money, ask them to send it to your UPI ID instead."))
    else:
        evidence = ["UPI payment QR", masked] + ([f"amount pre-filled: {cu} {am[:12]}"] if am else [])
        findings.append(_f("upi_payment_qr", "This QR asks you to PAY money", "payment_scam", "low", evidence,
                           "Scanning and approving a UPI QR sends money out of your account. That is normal when you are paying a shop or person you chose, but never when someone says you will 'receive' money.",
                           "Check the payee name and amount on your payment app before you approve. Only pay people you know and trust."))
    return "upi", details, findings


def _handle_url(payload: str):
    result = analyze_url(payload)
    findings = [
        Finding(rule_id=f"qr_link:{f.rule_id}", title="QR link: " + f.title, category=f.category,
                severity=f.severity, evidence=f.evidence, explanation=f.explanation,
                advice=f.advice, source="url-rules")
        for f in result.findings
    ]
    return "url", ({"Website": result.host} if result.host else {}), findings


def _classify(payload: str, context_receive: bool):
    text = payload.strip()
    low = text.lower()
    if low.startswith("upi://"):
        return _handle_upi(text, context_receive)
    if low.startswith(("http://", "https://")) or (BARE_URL_RE.match(text) and " " not in text):
        return _handle_url(text)
    if low.startswith(DANGEROUS):
        scheme = low.split(":", 1)[0] + ":"
        return "command", {}, [_f("qr_dangerous_scheme", f"Contains a '{scheme}' command, not a normal web link", "phishing", "high",
                                  [scheme], "Normal QR codes hold web links or payment details. Codes with script or file commands are unusual and can be used to attack your device.",
                                  "Do not open it.")]
    if low.startswith(ACTIONS):
        scheme = low.split(":", 1)[0] + ":"
        return "action", {}, [_f("qr_action_scheme", f"Starts a {scheme.rstrip(':')} action on your phone", "phishing", "medium",
                                 [scheme], "This QR can start a call, text or email with details chosen by whoever made it.",
                                 "Read the details your phone shows and cancel if you do not know the recipient.")]
    if low.startswith(CRYPTO):
        return "crypto", {}, [_f("qr_crypto", "Contains a cryptocurrency payment request", "investment_scam", "medium",
                                 [low.split(":", 1)[0] + ":"], "Cryptocurrency payments cannot be reversed. Scammers often ask for them.",
                                 "Do not send crypto to a QR code from a message, a stranger or a 'guaranteed returns' offer.")]
    if low.startswith("wifi:"):
        return "wifi", {}, [_f("qr_wifi", "Joins a Wi-Fi network", "other", "low", ["Wi-Fi details"],
                               "Joining an unknown Wi-Fi network can expose what you do online.",
                               "Only join networks from places you trust.")]
    findings: list[Finding] = []
    if len(text) >= 15:
        findings = [
            Finding(rule_id=f"qr_text:{f.rule_id}", title="QR text: " + f.title, category=f.category,
                    severity=f.severity, evidence=f.evidence, explanation=f.explanation,
                    advice=f.advice, source=f.source)
            for f in analyze_text(text).findings
        ]
    return "text", {}, findings


def _result(label, summary, categories, findings, decoded, next_steps) -> QrAnalysisResponse:
    return QrAnalysisResponse(
        risk_label=label, summary=summary, categories=categories, findings=findings, decoded=decoded,
        not_verified=NOT_VERIFIED, next_steps=next_steps, limitations=LIMITATIONS,
        engine_version=QR_RULESET_VERSION, ml_model="not used",
        analyzed_at=datetime.now(timezone.utc).isoformat(),
    )


def analyze_qr(data: bytes, context_receive: bool = False) -> QrAnalysisResponse:
    rgb = _load(data)
    payloads = _decode(rgb)

    if not payloads:
        return _result(
            "unable_to_determine",
            "No QR code could be read in this image. That does not tell us anything about whether it is safe.",
            [], [], [],
            ["Take the photo again closer, in good light, with the whole QR code and a white border visible and the camera straight on.",
             "Or crop the screenshot so the QR code fills most of the picture.",
             "If you cannot scan it, do not trust it. Ask the person or shop for another way to pay or reach them."],
        )

    findings: list[Finding] = []
    seen: set[str] = set()
    decoded: list[DecodedItem] = []
    for payload in payloads:
        kind, details, items = _classify(payload, context_receive)
        decoded.append(DecodedItem(kind=kind, raw=payload[:2000], details=details))
        for f in items:
            if f.rule_id not in seen:
                seen.add(f.rule_id)
                findings.append(f)

    if context_receive:
        findings.append(_f("receive_story", "You were told to scan this to receive something", "payment_scam", "medium",
                           ["you reported: told to scan to receive money, a refund or a prize"],
                           "'Scan this QR to receive money, a refund, a prize or a job payment' is a very common scam story, whatever the QR contains.",
                           "Do not scan anything to receive money. Real refunds and prizes arrive without you scanning or entering a PIN."))
    if len(payloads) > 1:
        findings.append(_f("multiple_codes", "More than one QR code was found in the image", "other", "low",
                           [f"{len(payloads)} codes"], "Scammers sometimes place a fake QR next to or over a real one.",
                           "Make sure you scan the code you meant to."))

    findings.sort(key=lambda f: SEVERITY_ORDER[f.severity])
    score = sum(SEVERITY_WEIGHT[f.severity] for f in findings)

    if len(findings) >= 2 and score >= 5:
        label = "high_concern"
        summary = "Several significant warning signs were found. Do not scan, pay or open anything from this QR code."
    elif score >= 2:
        label = "caution"
        summary = "Some suspicious signs were found. Verify before you pay or open anything from this QR code."
    else:
        label = "no_significant_indicators"
        summary = ("This QR code is a payment request. It looks like an ordinary one, but this does not prove it is safe. Pay only people you know and trust."
                   if any(d.kind == "upi" for d in decoded)
                   else "The checks found no significant warning signs in this QR code. This does not prove it is safe.")

    steps: list[str] = []
    for f in findings:
        if f.advice not in steps:
            steps.append(f.advice)
    steps.append("Never enter a UPI PIN to receive money. A PIN is only for paying.")
    steps.append("Be careful with QR stickers in public places. Check that no sticker has been placed over the original.")
    if label == "high_concern":
        steps.append("If you already paid or shared details, open the Emergency page now. In India, call 1930.")

    categories = sorted({f.category for f in findings if f.category != "other"})
    return _result(label, summary, categories, findings, decoded, steps)
