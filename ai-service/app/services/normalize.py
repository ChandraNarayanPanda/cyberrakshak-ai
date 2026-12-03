"""Undo common tricks used to hide words from simple checks.

- NFKC turns look-alike forms into plain letters (for example fullwidth "ＯＴＰ" becomes "OTP").
- Invisible "format" characters (zero-width spaces, joiners, direction marks, soft hyphens)
  are removed, so "O<zero-width>T<zero-width>P" is read as "OTP".

This only prepares text for the rules. It never runs or opens anything.
"""

import unicodedata


def normalize_for_rules(text: str) -> str:
    text = unicodedata.normalize("NFKC", text)
    text = "".join(ch for ch in text if unicodedata.category(ch) != "Cf")
    return " ".join(text.split())
