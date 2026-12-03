"""The rules only understand English. If most letters are from another script
(for example Devanagari for Hindi, or Odia), finding nothing does not mean
anything, so the result must be "unable to determine", never a calm label.

Limitation: Hindi or Odia written in English letters ("Hinglish") cannot be
detected this way and is checked with the English rules.
"""

LATIN_LIMIT = 0x024F  # end of the Latin Extended-B block
MIN_LETTERS = 8
NON_LATIN_SHARE = 0.3

UNSUPPORTED_SUMMARY = (
    "This text seems to be written mostly in a language other than English. Our checks only understand English, "
    "so we cannot give a result. This does not mean it is safe."
)
UNSUPPORTED_STEP = (
    "Do not click links, pay, or share OTPs, PINs or documents until you verify the sender through a phone number "
    "or website you find yourself."
)


def mostly_non_latin(text: str) -> bool:
    letters = [c for c in text if c.isalpha()]
    if len(letters) < MIN_LETTERS:
        return False
    other = sum(1 for c in letters if ord(c) > LATIN_LIMIT)
    return other / len(letters) > NON_LATIN_SHARE
