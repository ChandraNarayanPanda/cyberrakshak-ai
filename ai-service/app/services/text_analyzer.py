import re
from datetime import datetime, timezone

from app.rules.rules import RULES, RULESET_VERSION
from app.schemas.analysis import Finding, TextAnalysisResponse
from app.services.url_analyzer import analyze_url
from app.services.normalize import normalize_for_rules
from app.services.language import UNSUPPORTED_STEP, UNSUPPORTED_SUMMARY, mostly_non_latin

SEVERITY_WEIGHT = {"high": 3, "medium": 2, "low": 1}
SEVERITY_ORDER = {"high": 0, "medium": 1, "low": 2}
MIN_LENGTH = 15

# Matches negations such as "do not", "never ask you to" just before a hit.
NEGATION = re.compile(
    r"\b(?:do not|don't|dont|never|not|won't|will not|wouldn't|cannot|can't)\b[^.,;\n]{0,20}$",
    re.IGNORECASE,
)

LIMITATIONS = (
    "This is a first-stage check based on fixed rules. It can miss scams and can "
    "flag honest messages. 'No significant indicators found' does NOT mean a "
    "message is safe. Always verify independently."
)

NOT_VERIFIED = [
    "The sender's identity was not verified.",
    "Links were not checked against any threat-intelligence service.",
    "No machine-learning model was used (none has been trained yet).",
]


def _is_negated(text: str, start: int) -> bool:
    before = text[max(0, start - 40):start]
    return bool(NEGATION.search(before))


def _redact(snippet: str) -> str:
    return re.sub(r"\d{4,}", "****", snippet)


def _build_findings(text: str) -> list[Finding]:
    findings: list[Finding] = []
    for rule in RULES:
        snippets: list[str] = []
        for pattern in rule.patterns:
            for match in pattern.finditer(text):
                if rule.skip_if_negated and _is_negated(text, match.start()):
                    continue
                snippet = _redact(match.group(0))[:120]
                if snippet not in snippets:
                    snippets.append(snippet)
        if snippets:
            findings.append(
                Finding(
                    rule_id=rule.id,
                    title=rule.title,
                    category=rule.category,
                    severity=rule.severity,
                    evidence=snippets[:3],
                    explanation=rule.explanation,
                    advice=rule.advice,
                )
            )
    findings.sort(key=lambda f: SEVERITY_ORDER[f.severity])
    return findings


def analyze_text(text: str) -> TextAnalysisResponse:
    cleaned = normalize_for_rules(text)
    now = datetime.now(timezone.utc).isoformat()

    if len(cleaned) < MIN_LENGTH:
        return TextAnalysisResponse(
            risk_label="unable_to_determine",
            summary="The text is too short to analyze. Paste the full message.",
            categories=[],
            findings=[],
            not_verified=NOT_VERIFIED,
            next_steps=["Paste the complete message, including any links or phone numbers."],
            limitations=LIMITATIONS,
            engine_version=RULESET_VERSION,
            ml_model="not trained yet",
            analyzed_at=now,
        )

    findings = _build_findings(cleaned)
    findings.extend(_link_findings(cleaned, findings))
    findings.sort(key=lambda f: SEVERITY_ORDER[f.severity])
    score = sum(SEVERITY_WEIGHT[f.severity] for f in findings)

    if len(findings) >= 2 and score >= 5:
        label = "high_concern"
        summary = "Several significant warning signs were found. Treat this message as risky and verify independently before doing anything it asks."
    elif score >= 2:
        label = "caution"
        summary = "Some suspicious signs were found. They need verification before you act on this message."
    else:
        label = "no_significant_indicators"
        summary = "The current checks found no significant warning signs. This does not prove the message is safe."

    unsupported_language = mostly_non_latin(cleaned)
    if unsupported_language and label == "no_significant_indicators":
        label = "unable_to_determine"
        summary = UNSUPPORTED_SUMMARY

    next_steps: list[str] = []
    if unsupported_language:
        next_steps.append(UNSUPPORTED_STEP)
    for f in findings:
        if f.advice not in next_steps:
            next_steps.append(f.advice)
    next_steps.append("Verify using a phone number or website you find yourself, not one given in the message.")
    if label == "high_concern":
        next_steps.append("If you already paid or shared details, go to the Emergency page now. In India, call 1930.")

    categories = sorted({f.category for f in findings if f.category != "other"})

    return TextAnalysisResponse(
        risk_label=label,
        summary=summary,
        categories=categories,
        findings=findings,
        not_verified=NOT_VERIFIED,
        next_steps=next_steps,
        limitations=LIMITATIONS,
        engine_version=RULESET_VERSION,
        ml_model="not trained yet",
        analyzed_at=now,
    )



URL_PATTERN = re.compile(
    r"(?:https?://|www\.)[^\s<>\"']+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|in|net|org|xyz|top|click|tk|ml|cf|gq|work|loan|icu|buzz|rest|co|io|me|info|biz|site|online|live)\b(?:/[^\s<>\"']*)?",
    re.IGNORECASE,
)


def _link_findings(text: str, existing: list) -> list[Finding]:
    """Run each link found in the message through the URL analyzer."""
    already = {f.rule_id for f in existing}
    found: list[Finding] = []
    seen_links: set[str] = set()
    for match in URL_PATTERN.finditer(text):
        link = match.group(0).rstrip(".,;:!?)")
        if link.lower() in seen_links or len(seen_links) >= 5:
            continue
        seen_links.add(link.lower())
        result = analyze_url(link)
        for f in result.findings:
            if f.rule_id in {"no_https", "unusual_port"}:
                continue
            key = f"link:{f.rule_id}"
            if key in already:
                continue
            already.add(key)
            found.append(
                Finding(
                    rule_id=key,
                    title=f"Link in message: {f.title}",
                    category=f.category,
                    severity=f.severity,
                    evidence=[link[:120]] if f.rule_id != "brand_impersonation" else f.evidence + [link[:120]],
                    explanation=f.explanation,
                    advice=f.advice,
                    source="url-rules",
                )
            )
    return found
