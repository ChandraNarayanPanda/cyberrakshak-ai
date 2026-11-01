import re

CARD = re.compile(r"(?<!\d)(?:\d[ -]?){13,19}(?!\d)")
AADHAAR_SPACED = re.compile(r"(?<!\d)\d{4}[ -]\d{4}[ -]\d{4}(?!\d)")
AADHAAR_PLAIN = re.compile(r"(?<!\d)\d{12}(?!\d)")
PAN = re.compile(r"\b[A-Z]{5}\d{4}[A-Z]\b")
SECRET_CODE = re.compile(r"(?i)\b(otp|one[- ]time password|passcode|pin|cvv|cvc|verification code|code)\b([^0-9\n]{0,20})(\d{3,8})(?!\d)")
PHONE = re.compile(r"(?<!\d)((?:\+?91[ -]?)?)([6-9]\d{9})(?!\d)")


def _mask_phone(m: re.Match) -> str:
    digits = m.group(2)
    return m.group(1) + digits[:2] + "*" * 6 + digits[-2:]


def redact(text: str) -> str:
    """Hide card, Aadhaar, PAN, one-time codes and most of each phone number.
    Words, links and email addresses stay, because they are needed for the check."""
    text = CARD.sub(lambda m: "[card number hidden]" if len(re.sub(r"\D", "", m.group(0))) >= 13 else m.group(0), text)
    text = AADHAAR_SPACED.sub("[Aadhaar hidden]", text)
    text = AADHAAR_PLAIN.sub("[number hidden]", text)
    text = PAN.sub("[PAN hidden]", text)
    text = SECRET_CODE.sub(lambda m: m.group(1) + m.group(2) + "*" * len(m.group(3)), text)
    text = PHONE.sub(_mask_phone, text)
    return text
