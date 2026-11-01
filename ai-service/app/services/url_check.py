from app.schemas.analysis import Finding, Reputation, UrlAnalysisResponseV2
from app.services import threat_intel
from app.services.url_analyzer import analyze_url

THREAT_NAMES = {
    "SOCIAL_ENGINEERING": "a deceptive or phishing site",
    "MALWARE": "a site that may spread malware",
    "UNWANTED_SOFTWARE": "a site that may push unwanted software",
    "POTENTIALLY_HARMFUL_APPLICATION": "a site that may offer harmful apps",
}
ONLY_GOOGLE = "Only Google Safe Browsing was consulted. PhishTank, VirusTotal and other threat databases were not checked."


def analyze_url_with_reputation(url: str, check_reputation: bool = False, checker=None) -> UrlAnalysisResponseV2:
    base = analyze_url(url)
    data = base.model_dump()
    findings = [Finding(**f) for f in data["findings"]]
    not_verified = list(data["not_verified"])
    next_steps = list(data["next_steps"])
    label, summary, categories = data["risk_label"], data["summary"], list(data["categories"])
    reputation: Reputation | None = None

    if check_reputation:
        if base.risk_label == "unable_to_determine":
            reputation = Reputation(provider=threat_intel.PROVIDER, status="skipped",
                                    detail="Not checked, because this is not a normal web address.")
        else:
            reputation = (checker or threat_intel.check_safe_browsing)(url)

            if reputation.status == "match":
                types = reputation.threat_types
                described = ", ".join(THREAT_NAMES.get(t, t.replace("_", " ").lower()) for t in types) or "an unsafe site"
                findings.insert(0, Finding(
                    rule_id="threat_intel:google_safe_browsing",
                    title="Google Safe Browsing lists this address as possibly unsafe",
                    category="phishing" if "SOCIAL_ENGINEERING" in types or not types else "malware",
                    severity="high",
                    evidence=[f"listed as: {described}", f"checked: {reputation.checked_at}"],
                    explanation="Google Safe Browsing keeps lists of web addresses that may be phishing, malware or unwanted software. This address was on one of them when we checked. Google's lists are not perfect, so treat this as a strong warning, not proof.",
                    advice="Do not open this address or enter any details. If you already did, change the passwords involved and call your bank if you entered payment details.",
                    source="google-safe-browsing",
                ))
                label = "flagged_unsafe"
                summary = "Google Safe Browsing lists this address as possibly unsafe (it may be a deceptive, malware or unwanted-software site). Treat it as dangerous: do not open it or enter any details."
                next_steps.insert(0, "Do not open this address. If you already entered details or paid, open the Emergency page now. In India, call 1930.")
                categories = sorted(set(categories) | {findings[0].category})
                not_verified = [n for n in not_verified if "Google Safe Browsing" not in n] + [ONLY_GOOGLE]
            elif reputation.status == "no_match":
                not_verified = [n for n in not_verified if "Google Safe Browsing" not in n] + [
                    "Google Safe Browsing had no match for this address when checked. This does not mean it is safe, because new unsafe sites are often not listed yet.",
                    ONLY_GOOGLE,
                ]
            else:
                not_verified = [n for n in not_verified if "Google Safe Browsing" not in n] + [
                    f"Reputation check not performed: {reputation.detail}", ONLY_GOOGLE,
                ]

    return UrlAnalysisResponseV2(
        **{**data, "findings": findings, "not_verified": not_verified, "next_steps": next_steps,
           "risk_label": label, "summary": summary, "categories": categories, "reputation": reputation}
    )
