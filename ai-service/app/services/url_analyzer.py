import ipaddress
import re
from datetime import datetime, timezone
from urllib.parse import urlsplit

from app.schemas.analysis import Finding, UrlAnalysisResponse

URL_RULESET_VERSION = "url-rules-0.1.0"

SEVERITY_WEIGHT = {"high": 3, "medium": 2, "low": 1}
SEVERITY_ORDER = {"high": 0, "medium": 1, "low": 2}

SHORTENERS = {
    "bit.ly", "tinyurl.com", "cutt.ly", "rb.gy", "is.gd", "shorturl.at",
    "t.ly", "goo.gl", "ow.ly", "tiny.cc", "rebrand.ly", "buff.ly",
}

SUSPICIOUS_TLDS = {
    "zip", "mov", "xyz", "top", "click", "tk", "gq", "ml", "cf",
    "work", "loan", "icu", "buzz", "rest", "country",
}

SECOND_LEVEL = {"co", "com", "org", "net", "gov", "ac", "edu", "nic", "res"}

SUSPICIOUS_WORDS = [
    "login", "signin", "verify", "verification", "secure", "update", "kyc",
    "otp", "refund", "wallet", "account", "claim", "reward", "bonus",
    "gift", "free", "prize", "offer",
]

# Starter list of well-known brands and their official domains. It is NOT
# complete, so a missing brand never means a site is safe.
BRANDS = {
    "sbi": {"sbi.co.in", "onlinesbi.sbi", "onlinesbi.com", "sbicard.com"},
    "hdfc": {"hdfcbank.com", "hdfc.com", "hdfclife.com", "hdfcergo.com"},
    "hdfcbank": {"hdfcbank.com", "hdfc.com", "hdfclife.com", "hdfcergo.com"},
    "icici": {"icicibank.com", "icicilombard.com", "iciciprulife.com", "icicidirect.com"},
    "icicibank": {"icicibank.com", "icicilombard.com", "iciciprulife.com", "icicidirect.com"},
    "axisbank": {"axisbank.com"},
    "paytm": {"paytm.com", "paytmbank.com"},
    "phonepe": {"phonepe.com"},
    "paypal": {"paypal.com", "paypal.me"},
    "amazon": {"amazon.in", "amazon.com", "amazon.co.uk", "amazonaws.com", "amazon.jobs"},
    "flipkart": {"flipkart.com"},
    "google": {"google.com", "google.co.in", "googleapis.com", "googleusercontent.com", "gstatic.com", "withgoogle.com"},
    "microsoft": {"microsoft.com", "microsoftonline.com", "live.com", "office.com", "azure.com"},
    "irctc": {"irctc.co.in"},
    "npci": {"npci.org.in"},
    "linkedin": {"linkedin.com"},
    "naukri": {"naukri.com"},
    "netflix": {"netflix.com"},
    "instagram": {"instagram.com"},
    "facebook": {"facebook.com", "fb.com"},
    "whatsapp": {"whatsapp.com", "whatsapp.net"},
}

LIMITATIONS = (
    "This check only inspects the text of the address. The link was not opened "
    "and no threat database was consulted, so it can miss dangerous links and "
    "flag harmless ones. 'No significant indicators found' does NOT mean a "
    "website is safe."
)

NOT_VERIFIED = [
    "The link was not opened, so the real destination page was not examined.",
    "The address was not checked against Google Safe Browsing, PhishTank, or any other threat-intelligence service.",
    "Domain age, ownership, and reputation were not checked.",
    "A padlock or https:// does not prove a site is trustworthy. Scam sites use HTTPS too.",
]

NORMALIZE_MAP = str.maketrans({"0": "o", "1": "l", "3": "e", "5": "s"})


def _finding(rule_id, title, category, severity, evidence, explanation, advice):
    return Finding(
        rule_id=rule_id,
        title=title,
        category=category,
        severity=severity,
        evidence=evidence,
        explanation=explanation,
        advice=advice,
        source="url-rules",
    )


def _registrable(labels: list[str]) -> str:
    if len(labels) >= 3 and len(labels[-1]) == 2 and labels[-2] in SECOND_LEVEL:
        return ".".join(labels[-3:])
    if len(labels) >= 2:
        return ".".join(labels[-2:])
    return labels[0]


def _normalize(text: str) -> str:
    text = text.lower().replace("rn", "m").replace("vv", "w")
    return text.translate(NORMALIZE_MAP)


def _brand_hits(host: str, registrable: str) -> list[str]:
    hits: list[str] = []
    tokens = [t for t in re.split(r"[.\-]", _normalize(host)) if t]
    for brand, official in BRANDS.items():
        if registrable in official or any(host == d or host.endswith("." + d) for d in official):
            continue
        for token in tokens:
            if token == brand or (len(brand) >= 5 and (token.startswith(brand) or token.endswith(brand))):
                hits.append(brand)
                break
    return hits


def _unable(message: str, host: str | None = None) -> UrlAnalysisResponse:
    return UrlAnalysisResponse(
        host=host,
        risk_label="unable_to_determine",
        summary=message,
        categories=[],
        findings=[],
        not_verified=NOT_VERIFIED,
        next_steps=["Paste the complete web address, for example https://example.com/page"],
        limitations=LIMITATIONS,
        engine_version=URL_RULESET_VERSION,
        ml_model="not used",
        analyzed_at=datetime.now(timezone.utc).isoformat(),
    )


def analyze_url(raw: str) -> UrlAnalysisResponse:
    candidate = raw.strip()
    if not candidate or re.search(r"\s", candidate):
        return _unable("This does not look like a single web address.")
    if candidate.lower().startswith(("javascript:", "data:", "file:", "vbscript:")):
        return _unable("This is not a normal web link, so it cannot be analyzed here. Do not open it.")

    had_scheme = "://" in candidate
    to_parse = candidate if had_scheme else "http://" + candidate
    try:
        parts = urlsplit(to_parse)
        host = parts.hostname
        port = parts.port
    except ValueError:
        return _unable("This is not a valid web address.")
    if parts.scheme not in ("http", "https") or not host:
        return _unable("This is not a valid web address.")

    host = host.rstrip(".")
    findings: list[Finding] = []

    if "@" in parts.netloc:
        findings.append(_finding(
            "userinfo_trick", "Contains an '@' before the real website name", "phishing", "high",
            ["the text before '@' is ignored by browsers; the real site is " + host],
            "Scammers put a trusted name before '@' so the link looks safe, but the browser goes to the site after '@'.",
            "Do not open it. Type the official website address yourself.",
        ))

    is_ip = False
    try:
        ipaddress.ip_address(host)
        is_ip = True
    except ValueError:
        pass

    registrable = host
    if is_ip:
        findings.append(_finding(
            "ip_host", "Uses a raw IP address instead of a website name", "phishing", "medium",
            [host],
            "Real companies almost always use a proper domain name. IP-address links are often used for throwaway scam pages.",
            "Do not open it. Find the organization's official website yourself.",
        ))
    else:
        labels = host.split(".")
        registrable = _registrable(labels)

        if registrable in SHORTENERS or host in SHORTENERS:
            findings.append(_finding(
                "url_shortener", "Link-shortening service hides the real destination", "phishing", "medium",
                [host],
                "A shortened link hides where it leads. This tool did not follow it, so the destination is unknown.",
                "Do not open it. Ask the sender for the full link, or go to the official site directly.",
            ))

        if not host.isascii() or any(label.startswith("xn--") for label in labels):
            findings.append(_finding(
                "lookalike_characters", "Uses special characters that can imitate real letters", "phishing", "medium",
                [host],
                "Some scam domains use foreign-alphabet letters that look like English ones.",
                "Do not click it. Type the official address yourself.",
            ))

        hits = _brand_hits(host, registrable)
        if hits:
            findings.append(_finding(
                "brand_impersonation", "Uses a well-known brand name on an unofficial domain", "phishing", "high",
                [f"'{hits[0]}' appears in the address, but the main domain is '{registrable}'"],
                "Scammers add trusted brand names to their own domains. The name in the address does not prove who runs the site.",
                "Do not log in or pay. Go to the brand's official app or website by typing the address yourself.",
            ))

        if len(labels) >= 5:
            findings.append(_finding(
                "many_subdomains", "Has an unusually long chain of sub-domains", "phishing", "medium",
                [host],
                "Long chains can push the real domain out of sight on small screens.",
                "Check the last two parts of the address before the first '/'. That is the real owner.",
            ))

        if labels[-1] in SUSPICIOUS_TLDS:
            findings.append(_finding(
                "unusual_ending", f"Ends in '.{labels[-1]}', often used for throwaway sites", "phishing", "low",
                [f".{labels[-1]}"],
                "Cheap endings like this are used often in scams, but many honest sites use them too. It counts for little alone.",
                "Look for other signs before judging.",
            ))

        if host.count("-") >= 3:
            findings.append(_finding(
                "many_hyphens", "Has many hyphens in the domain name", "phishing", "low",
                [host],
                "Long hyphenated names are common in scam domains, but not proof by themselves.",
                "Compare with the organization's official website.",
            ))

    tokens = re.split(r"[^a-z0-9]+", (host + " " + parts.path).lower())
    word_hits = [w for w in SUSPICIOUS_WORDS if w in tokens]
    if word_hits:
        findings.append(_finding(
            "suspicious_words", "Contains words often used in phishing links", "phishing", "low",
            word_hits[:5],
            "Words like 'login' or 'verify' are common in scam links, but also in honest sites. They count for little alone.",
            "Judge it together with the other signs.",
        ))

    if port not in (None, 80, 443):
        findings.append(_finding(
            "unusual_port", "Uses an unusual network port", "phishing", "low",
            [f"port {port}"],
            "Normal public websites rarely use unusual ports.",
            "Be cautious and verify the site another way.",
        ))

    if had_scheme and parts.scheme == "http":
        findings.append(_finding(
            "no_https", "Not encrypted (http://)", "other", "low",
            ["http://"],
            "Information you type can be seen in transit. Note that https:// alone does NOT make a site safe either.",
            "Never enter passwords or card details on an http:// page.",
        ))

    findings.sort(key=lambda f: SEVERITY_ORDER[f.severity])
    score = sum(SEVERITY_WEIGHT[f.severity] for f in findings)

    if len(findings) >= 2 and score >= 5:
        label = "high_concern"
        summary = "Several significant warning signs were found in this address. Do not open it or enter any details."
    elif score >= 2:
        label = "caution"
        summary = "Some suspicious signs were found in this address. Verify before opening it."
    else:
        label = "no_significant_indicators"
        summary = "The address check found no significant warning signs. This does not prove the website is safe."

    next_steps: list[str] = []
    for f in findings:
        if f.advice not in next_steps:
            next_steps.append(f.advice)
    next_steps.append("Instead of using the link, open the official app or type the official website address yourself.")
    next_steps.append("Never enter passwords, OTPs, or card details on a page you reached through a link in a message.")
    if label == "high_concern":
        next_steps.append("If you already entered details or paid, go to the Emergency page now. In India, call 1930.")

    categories = sorted({f.category for f in findings if f.category != "other"})

    return UrlAnalysisResponse(
        host=host,
        risk_label=label,
        summary=summary,
        categories=categories,
        findings=findings,
        not_verified=NOT_VERIFIED,
        next_steps=next_steps,
        limitations=LIMITATIONS,
        engine_version=URL_RULESET_VERSION,
        ml_model="not used",
        analyzed_at=datetime.now(timezone.utc).isoformat(),
    )
