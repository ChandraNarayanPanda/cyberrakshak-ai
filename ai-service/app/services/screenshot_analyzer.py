from datetime import datetime, timezone

from app.schemas.analysis import OcrInfo, ScreenshotAnalysisResponse
from app.services.ocr_engine import read_lines
from app.services.qr_analyzer import _load
from app.services.redact import redact
from app.services.text_analyzer import analyze_text

SCREENSHOT_RULESET_VERSION = "screenshot-0.1.0"
MIN_TEXT = 15
LOW_CONFIDENCE = 0.6
OCR_ENGINE = "RapidOCR (PP-OCR), English"

LIMITATIONS = (
    "The text was read from your image by OCR software, which can misread words, miss small or blurry text, "
    "and cannot read some fonts or languages. Only English is supported. The scam check then uses a small set of "
    "fixed rules, so it can miss scams and flag honest messages. 'No significant indicators found' does NOT mean "
    "the message is safe."
)

OCR_NOT_VERIFIED = [
    "The text came from OCR and may contain reading mistakes. Compare it with your image.",
    "Anything that is only in the picture (logos, profile photos, who sent it) was not analyzed.",
]


def analyze_screenshot(data: bytes) -> ScreenshotAnalysisResponse:
    rgb = _load(data)
    lines = read_lines(rgb)
    now = datetime.now(timezone.utc).isoformat()

    text = redact("\n".join(l.text for l in lines))[:5000]
    confidence = sum(l.confidence for l in lines) / len(lines) if lines else 0.0
    ocr = OcrInfo(lines=len(lines), confidence=round(confidence, 2), engine=OCR_ENGINE)

    if len(text.strip()) < MIN_TEXT:
        return ScreenshotAnalysisResponse(
            risk_label="unable_to_determine",
            summary="We could not read enough text in this image. That tells us nothing about whether the message is safe.",
            categories=[], findings=[], extracted_text=text, ocr=ocr,
            not_verified=OCR_NOT_VERIFIED,
            next_steps=[
                "Use a sharper screenshot of the whole message, not a photo of a screen.",
                "Or type or paste the message into the Message checker.",
                "If you cannot check it, do not act on it. Verify with the real organization using a number you find yourself.",
            ],
            limitations=LIMITATIONS, engine_version=SCREENSHOT_RULESET_VERSION, ml_model="not trained yet", analyzed_at=now,
        )

    base = analyze_text(text)
    label, summary = base.risk_label, base.summary
    notes = list(OCR_NOT_VERIFIED)

    if confidence < LOW_CONFIDENCE:
        notes.insert(0, f"The image was hard to read (average OCR confidence {round(confidence * 100)}%), so some text may be wrong or missing.")
        if label == "no_significant_indicators":
            label = "unable_to_determine"
            summary = "The text in this image was hard to read, so the check may have missed warning signs. Try a clearer screenshot."

    return ScreenshotAnalysisResponse(
        risk_label=label, summary=summary, categories=base.categories, findings=base.findings,
        extracted_text=text, ocr=ocr,
        not_verified=list(dict.fromkeys(notes + list(base.not_verified))),
        next_steps=base.next_steps, limitations=LIMITATIONS,
        engine_version=f"{SCREENSHOT_RULESET_VERSION} + {base.engine_version}", ml_model=base.ml_model, analyzed_at=now,
    )
