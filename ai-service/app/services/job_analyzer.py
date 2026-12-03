import re
from datetime import datetime, timezone

from app.schemas.analysis import Check, Claim, Finding, JobAnalysisRequest, JobAnalysisResponse
from app.services.text_analyzer import SEVERITY_ORDER, SEVERITY_WEIGHT, analyze_text
from app.services.url_analyzer import analyze_url
from app.services.normalize import normalize_for_rules
from app.services.language import UNSUPPORTED_STEP, UNSUPPORTED_SUMMARY, mostly_non_latin

JOB_RULESET_VERSION = "job-rules-0.1.0"

FREE_EMAIL = {
    "gmail.com", "googlemail.com", "yahoo.com", "yahoo.in", "yahoo.co.in", "ymail.com",
    "outlook.com", "hotmail.com", "live.com", "rediffmail.com", "proton.me",
    "protonmail.com", "icloud.com", "aol.com", "zoho.com", "mail.com",
}

JOB_PLATFORMS = {
    "linkedin.com", "naukri.com", "indeed.com", "internshala.com", "glassdoor.com",
    "foundit.in", "monster.com", "shine.com", "unstop.com", "wellfound.com",
}

COMPANY_WORDS = {
    "inc", "ltd", "pvt", "private", "limited", "llp", "corp", "corporation", "company",
    "technologies", "technology", "tech", "solutions", "services", "systems", "india",
    "group", "global", "consulting", "software", "infotech", "industries", "enterprises",
    "the", "and",
}

LOOKALIKE_IDS = {"brand_impersonation", "lookalike_characters", "unusual_ending", "many_hyphens"}

EMAIL_RE = re.compile(r"^[^@\s]{1,64}@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+)$")
FOUND_EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+")
LINK_RE = re.compile(r"(?:https?://|www\.)[^\s<>\"']+", re.IGNORECASE)


def _rx(pattern: str):
    return re.compile(pattern, re.IGNORECASE)


JOB_RULES = [
    {
        "id": "job_payment_request",
        "title": "Asks you to pay a specific amount",
        "category": "job_scam",
        "severity": "high",
        "pattern": _rx(r"\b(?:pay|deposit|transfer|send)\s+(?:us\s+|the\s+|an?\s+)?(?:amount\s+of\s+)?(?:\u20b9|rs\.?|inr)\s?\d"),
        "explanation": "Genuine employers do not ask candidates to send money. A payment request before or after an offer is the clearest sign of a job scam.",
        "advice": "Do not pay. Verify the offer with the company's official HR contact first.",
    },
    {
        "id": "cheque_overpayment",
        "title": "Mentions a cheque you should deposit and pass on",
        "category": "job_scam",
        "severity": "high",
        "pattern": _rx(r"\b(?:cheque|check)\b[^.\n]{0,60}\b(?:deposit|cash|send back|forward|transfer|remaining)\b"),
        "explanation": "In cheque scams you deposit a fake cheque and send part of the money back. The cheque bounces later and you lose your own money.",
        "advice": "Do not deposit the cheque or send any money. Talk to your bank.",
    },
    {
        "id": "messaging_app_interview",
        "title": "Interview or hiring happens only on Telegram or WhatsApp",
        "category": "job_scam",
        "severity": "medium",
        "pattern": _rx(r"\b(?:interview|hr|recruit\w*|hiring|screening|onboarding)\b[^.\n]{0,60}\b(?:telegram|whatsapp|signal)\b|\b(?:telegram|whatsapp)\b[^.\n]{0,40}\b(?:interview|hr|join|apply|onboarding)\b"),
        "explanation": "Real companies usually interview by email-scheduled video calls or in person. Some honest small firms use WhatsApp, but fake offers lean on it heavily.",
        "advice": "Ask for an interview on the company's official video platform or in person.",
    },
    {
        "id": "guaranteed_selection",
        "title": "Promises a job or selection without a real interview",
        "category": "job_scam",
        "severity": "medium",
        "pattern": _rx(r"\b(?:no interview|without (?:an |any )?interview|directly selected|instantly? (?:selected|hired)|100\s?% (?:selection|placement|job)|guaranteed (?:job|placement|selection))\b"),
        "explanation": "No genuine employer can guarantee a job without assessing you.",
        "advice": "Be cautious. Verify that the company really has this opening.",
    },
    {
        "id": "equipment_purchase",
        "title": "Asks you to buy equipment or a kit yourself",
        "category": "job_scam",
        "severity": "medium",
        "pattern": _rx(r"\b(?:buy|purchase|pay for)\b[^.\n]{0,30}\b(?:laptop|equipment|software|id card|uniform|kit|device)\b"),
        "explanation": "Fake employers often ask you to buy equipment from a specific seller, then disappear. Some honest firms reimburse purchases, so check this carefully.",
        "advice": "Do not buy anything before the job is verified, and never from a seller the recruiter names.",
    },
    {
        "id": "no_skills_needed",
        "title": "Says no experience or skills are needed",
        "category": "job_scam",
        "severity": "low",
        "pattern": _rx(r"\bno (?:experience|skills?|qualifications?)\s+(?:is |are )?(?:needed|required|necessary)\b"),
        "explanation": "Entry-level roles exist, so this alone means little. It matters when combined with high pay or fee requests.",
        "advice": "Judge it together with the other signs.",
    },
]


def _redact(text: str) -> str:
    return re.sub(r"\d{4,}", "****", text)


def _rule_findings(text: str) -> list[Finding]:
    out: list[Finding] = []
    for rule in JOB_RULES:
        snippets: list[str] = []
        for match in rule["pattern"].finditer(text):
            snippet = _redact(match.group(0))[:120]
            if snippet not in snippets:
                snippets.append(snippet)
        if snippets:
            out.append(Finding(
                rule_id=rule["id"], title=rule["title"], category=rule["category"],
                severity=rule["severity"], evidence=snippets[:3],
                explanation=rule["explanation"], advice=rule["advice"], source="job-rules",
            ))
    return out


def _company_core(company: str | None) -> list[str]:
    words = re.findall(r"[a-z0-9]+", (company or "").lower())
    return [w for w in words if w not in COMPANY_WORDS and len(w) >= 3]


def _email_review(email: str | None, company: str | None) -> tuple[list[Finding], Check]:
    if not email:
        return [], Check(name="Recruiter email", status="not_checked", detail="No recruiter email was provided.")
    match = EMAIL_RE.match(email)
    if not match:
        return [], Check(name="Recruiter email", status="not_checked",
                         detail="The address is not in a valid email format, so it could not be checked.")

    domain = match.group(1).lower()
    findings: list[Finding] = []
    notes: list[str] = []

    if domain in FREE_EMAIL:
        findings.append(Finding(
            rule_id="free_email_recruiter",
            title="Recruiter uses a free personal email address",
            category="job_scam", severity="medium",
            evidence=[f"email domain: {domain}"],
            explanation="Established companies usually email from their own domain. Free addresses are easy to create and are common in fake offers, but some small recruiters and freelancers do use them.",
            advice="Ask for the offer to come from an email on the company's own website domain, and confirm it with the company's official HR contact.",
            source="job-rules",
        ))
    else:
        core = _company_core(company)
        compact = re.sub(r"[^a-z0-9]", "", domain)
        if core:
            joined = "".join(core)
            matches = joined in compact or any(len(w) >= 4 and w in compact for w in core)
            if matches:
                notes.append("The domain contains the company name you entered.")
            else:
                findings.append(Finding(
                    rule_id="email_company_mismatch",
                    title="Recruiter email domain does not match the company name",
                    category="job_scam", severity="medium",
                    evidence=[f"email domain: {domain}"],
                    explanation=f"The domain '{domain}' does not contain the company name you entered ('{(company or '')[:60]}'). This can be innocent, for example a hiring agency or a parent company, but impersonators often use unrelated domains.",
                    advice="Ask the recruiter which company they work for, then confirm through that company's official website.",
                    source="job-rules",
                ))
        else:
            notes.append("No company name was entered, so the domain could not be compared with one.")

        for f in analyze_url(domain).findings:
            if f.rule_id in LOOKALIKE_IDS:
                findings.append(Finding(
                    rule_id=f"email_domain:{f.rule_id}",
                    title="Recruiter email domain: " + f.title,
                    category=f.category, severity=f.severity,
                    evidence=[f"email domain: {domain}"],
                    explanation=f.explanation, advice=f.advice, source="url-rules",
                ))

    if findings:
        detail = "Concerns found: " + "; ".join(f.title for f in findings) + "."
        return findings, Check(name="Recruiter email", status="concern", detail=detail)

    detail = (f"No concerns found with the domain {domain}. " + " ".join(notes) +
              " This does not prove the recruiter is real, because anyone can register a similar-looking domain.")
    return findings, Check(name="Recruiter email", status="no_issue_found", detail=detail.strip())


def _link_review(url: str | None) -> tuple[list[Finding], Check]:
    if not url:
        return [], Check(name="Job link", status="not_checked", detail="No job link was provided.")
    result = analyze_url(url)
    if result.risk_label == "unable_to_determine":
        return [], Check(name="Job link", status="not_checked", detail=result.summary)

    host = result.host or ""
    out = [
        Finding(
            rule_id=f"job_url:{f.rule_id}", title="Job link: " + f.title, category=f.category,
            severity=f.severity, evidence=f.evidence, explanation=f.explanation,
            advice=f.advice, source="url-rules",
        )
        for f in result.findings
    ]
    on_platform = any(host == p or host.endswith("." + p) for p in JOB_PLATFORMS)
    if out:
        return out, Check(name="Job link", status="concern",
                          detail="Concerns found: " + "; ".join(f.title for f in result.findings) + ".")
    detail = "The address was inspected as text only. It was not opened and not checked against threat databases."
    if on_platform:
        detail += f" The link is on a job-listing site ({host}). Anyone can post there, so the employer still needs checking."
    return out, Check(name="Job link", status="no_issue_found", detail=detail)


def _clean(value: str | None) -> str | None:
    value = (value or "").strip()
    return value or None


def analyze_job(req: JobAnalysisRequest) -> JobAnalysisResponse:
    description = normalize_for_rules(req.description)
    company = _clean(req.company_name)
    title = _clean(req.job_title)
    email = _clean(req.recruiter_email)
    url = _clean(req.job_url)
    combined = f"{title}. {description}" if title else description

    findings: list[Finding] = []
    seen: set[str] = set()

    def add(items: list[Finding]) -> None:
        for f in items:
            if f.rule_id not in seen:
                seen.add(f.rule_id)
                findings.append(f)

    text_findings = analyze_text(combined).findings
    wording_findings = _rule_findings(combined)
    add(text_findings)
    add(wording_findings)
    email_findings, email_check = _email_review(email, company)
    add(email_findings)
    link_findings, link_check = _link_review(url)
    add(link_findings)

    findings.sort(key=lambda f: SEVERITY_ORDER[f.severity])
    score = sum(SEVERITY_WEIGHT[f.severity] for f in findings)

    wording_hits = text_findings + wording_findings
    if wording_hits:
        wording_check = Check(name="Offer wording", status="concern",
                              detail="Found: " + "; ".join(f.title for f in wording_hits[:4]) + ".")
    else:
        wording_check = Check(name="Offer wording", status="no_issue_found",
                              detail="No known warning phrases were found. This is a small rule set, so it can miss things.")

    checks = [
        email_check,
        link_check,
        wording_check,
        Check(name="Company registration and existence", status="not_checked",
              detail="Not looked up. Use the official sources in the checklist below."),
        Check(name="Recruiter identity", status="not_checked",
              detail="Not verified. Only you can confirm it through the company's official contacts."),
    ]

    claims: list[Claim] = []
    if company:
        claims.append(Claim(label="Company", value=company, source="you_entered"))
    if title:
        claims.append(Claim(label="Job title", value=title, source="you_entered"))
    if email:
        claims.append(Claim(label="Recruiter email", value=email, source="you_entered"))
    if url:
        claims.append(Claim(label="Job link", value=url[:200], source="you_entered"))
    for found in list(dict.fromkeys(FOUND_EMAIL_RE.findall(description)))[:3]:
        if not email or found.lower() != email.lower():
            claims.append(Claim(label="Email in the offer text", value=found, source="found_in_text"))
    for found in list(dict.fromkeys(LINK_RE.findall(description)))[:3]:
        claims.append(Claim(label="Link in the offer text", value=found[:200].rstrip(".,;:!?)"), source="found_in_text"))

    missing: list[str] = []
    if not company:
        missing.append("No company name was given, so the recruiter's email domain could not be compared with it.")
    if not email:
        missing.append("No recruiter email was given.")
    if not url:
        missing.append("No job link was given.")
    missing.append("Nothing here independently confirms that the company exists, that this role is real, or who the recruiter is.")

    ids = {f.rule_id for f in findings}
    checklist = [
        "Type the company's official website address yourself (do not use links from the offer) and open its Careers page. Check that this exact role is listed.",
        "Find the company's HR email or phone number on its official website, and ask them to confirm the offer and the recruiter's name.",
        "For an Indian company, look up its registration on the Ministry of Corporate Affairs website (mca.gov.in) and compare the name and address.",
        "Search for the recruiter on LinkedIn. Check that the profile shows this company and has real history. A profile alone is not proof.",
        "Ask your college placement cell, or a senior who works at the company, whether they know about this offer.",
        "Do not send Aadhaar, PAN, bank details or a selfie until the offer is verified through the company's official channels.",
        "Real employers do not charge you to apply, interview, train or join. Do not pay anything.",
    ]
    if "free_email_recruiter" in ids or "email_company_mismatch" in ids:
        checklist.insert(1, "Ask the recruiter to send the offer from an email on the company's own domain, then confirm that address on the company's official website.")
    if "messaging_app_interview" in ids:
        checklist.append("Ask for an interview on the company's official video platform or in person, not only on a chat app.")

    if len(findings) >= 2 and score >= 5:
        label = "high_concern"
        summary = "Several significant warning signs were found in this offer. Do not pay, share documents, or reply until you have verified it through the company's official contacts."
    elif score >= 2:
        label = "caution"
        summary = "Some warning signs were found that need verification. This does not prove the offer is fake. Work through the checklist before you act."
    else:
        label = "no_significant_indicators"
        summary = "The checks found no significant warning signs. This does not prove the offer is real. Company and recruiter were not verified, so use the checklist."

    unsupported_language = mostly_non_latin(combined)
    if unsupported_language and label == "no_significant_indicators":
        label = "unable_to_determine"
        summary = UNSUPPORTED_SUMMARY

    next_steps: list[str] = []
    if unsupported_language:
        next_steps.append(UNSUPPORTED_STEP)
    for f in findings:
        if f.advice not in next_steps:
            next_steps.append(f.advice)
    next_steps = next_steps[:6]
    next_steps.append("Work through the verification checklist below before you reply with any personal details.")
    if label == "high_concern":
        next_steps.append("If you already paid or shared documents, open the Emergency page now. In India, call 1930.")

    categories = sorted({f.category for f in findings if f.category != "other"})

    return JobAnalysisResponse(
        risk_label=label,
        summary=summary,
        categories=categories,
        findings=findings,
        claims=claims,
        checks=checks,
        missing_evidence=missing,
        checklist=checklist,
        not_verified=[
            "Whether the company exists or is registered was not checked.",
            "The recruiter's identity was not verified.",
            "Whether this role is really listed by the employer was not checked.",
            "Links were not opened or checked against any threat database.",
        ],
        next_steps=next_steps,
        limitations=(
            "This check uses a small set of fixed rules plus basic email and link inspection. It cannot confirm that a "
            "company or recruiter is genuine, and it can flag honest offers or miss fake ones. A missing warning sign is "
            "not proof of a real job. High pay, an unfamiliar company or poor grammar alone do not make an offer fraudulent."
        ),
        engine_version=JOB_RULESET_VERSION,
        ml_model="not trained yet",
        analyzed_at=datetime.now(timezone.utc).isoformat(),
    )
