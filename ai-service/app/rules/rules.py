import re
from dataclasses import dataclass

RULESET_VERSION = "rules-0.1.0"


def _c(*patterns: str) -> tuple:
    return tuple(re.compile(p, re.IGNORECASE) for p in patterns)


@dataclass(frozen=True)
class Rule:
    id: str
    title: str
    category: str
    severity: str  # "high", "medium" or "low"
    patterns: tuple
    explanation: str
    advice: str
    skip_if_negated: bool = False


RULES = [
    Rule(
        id="credential_request",
        title="Asks for an OTP, PIN, password or CVV",
        category="payment_scam",
        severity="high",
        patterns=_c(
            r"\b(?:share|send|give|tell|provide|enter|confirm|verify|forward|read out)\b[^.\n]{0,40}?\b(?:otp|one[- ]time[- ]password|upi[- ]pin|atm[- ]pin|pin(?![- ]?code)|password|cvv|passcode|recovery code)\b"
        ),
        explanation="Real banks and services never ask you to share OTPs, PINs, passwords or CVV codes.",
        advice="Never share OTPs, PINs, passwords or CVV with anyone, even someone claiming to be from your bank.",
        skip_if_negated=True,
    ),
    Rule(
        id="upfront_fee",
        title="Asks for an upfront fee or deposit",
        category="job_scam",
        severity="high",
        patterns=_c(
            r"\b(?:registration|processing|security|training|joining|onboarding|verification|refundable|kit)\s+(?:fee|fees|deposit|charges?|amount)\b"
        ),
        explanation="Genuine employers do not charge candidates to apply, train or join. Upfront fees are a classic advance-fee scam sign.",
        advice="Do not pay. Confirm the offer through the company's official website or HR contact that you find yourself.",
    ),
    Rule(
        id="guaranteed_returns",
        title="Promises guaranteed or unrealistic returns",
        category="investment_scam",
        severity="high",
        patterns=_c(
            r"\b(?:guaranteed|assured|fixed|risk[- ]free)\s+(?:returns?|profits?|income|earnings?)\b",
            r"\bdouble your (?:money|investment)\b",
            r"\b\d+\s?%\s*(?:daily|weekly)\s+(?:returns?|profits?)\b",
        ),
        explanation="No legitimate investment can guarantee high returns without risk.",
        advice="Do not invest. Check whether the platform is registered with a regulator such as SEBI, using the regulator's own website.",
    ),
    Rule(
        id="remote_access_app",
        title="Asks you to install a remote-access app",
        category="impersonation",
        severity="high",
        patterns=_c(
            r"\b(?:install|download|open)\b[^.\n]{0,40}\b(?:anydesk|teamviewer|quicksupport|rustdesk|ultraviewer|remote (?:access|desktop|support)(?: app| software| tool)?)\b"
        ),
        explanation="Scammers use remote-access apps to see your screen and take control of banking apps.",
        advice="Do not install it. If you already did, uninstall it, disconnect from the internet, and call your bank.",
    ),
    Rule(
        id="arrest_threat",
        title="Threatens arrest or legal action",
        category="impersonation",
        severity="high",
        patterns=_c(
            r"\b(?:digital arrest|arrest warrant|you (?:will|are going to) be arrested|legal action (?:will|shall) be taken)\b",
            r"\b(?:fir|case) (?:will be )?(?:filed|registered) against you\b",
        ),
        explanation="Police and agencies do not demand money or personal details over calls or messages, and there is no such thing as a legal 'digital arrest'.",
        advice="Hang up or stop replying. Contact your local police station directly, or call 1930 in India if you feel threatened.",
    ),
    Rule(
        id="qr_to_receive_money",
        title="Asks you to scan a QR code to receive money",
        category="payment_scam",
        severity="high",
        patterns=_c(
            r"\bscan\b[^.\n]{0,30}\b(?:qr|code)\b[^.\n]{0,50}\b(?:receive|get|refund|claim|credit)\b"
        ),
        explanation="You never need to scan a QR code or enter a PIN to receive money. Scanning authorizes a payment out of your account.",
        advice="Do not scan. Money is received without any action from you.",
    ),
    Rule(
        id="account_threat",
        title="Warns that an account or KYC will be blocked",
        category="phishing",
        severity="medium",
        patterns=_c(
            r"\b(?:account|card|sim|kyc|number)\b[^.\n]{0,30}\b(?:blocked|suspended|deactivated|frozen|closed|expired|expires)\b",
            r"\bkyc\b[^.\n]{0,30}\b(?:update|pending|expired|verification)\b",
        ),
        explanation="Fake blocking or KYC warnings create panic so you click a link or share details.",
        advice="Open your bank's official app or website by typing the address yourself, and check there.",
    ),
    Rule(
        id="suspicious_link",
        title="Contains a shortened or IP-address link",
        category="phishing",
        severity="medium",
        patterns=_c(
            r"\b(?:https?://)?(?:bit\.ly|tinyurl\.com|cutt\.ly|rb\.gy|is\.gd|shorturl\.at|t\.ly)/\S+",
            r"https?://\d{1,3}(?:\.\d{1,3}){3}\S*",
        ),
        explanation="Shortened links hide where they lead, and raw IP-address links are unusual for real companies. This link has NOT been checked yet.",
        advice="Do not open the link. Use the URL checker (coming soon) or go to the official website directly.",
    ),
    Rule(
        id="unrealistic_earnings",
        title="Promises very high earnings for easy work",
        category="job_scam",
        severity="medium",
        patterns=_c(
            r"\b(?:earn|make)\b[^.\n]{0,25}(?:\u20b9|rs\.?|inr|\$)\s?\d[\d,]{2,}\s*(?:/|per|a|every)?\s*(?:day|daily|week|weekly|hour)\b"
        ),
        explanation="Very high pay for little work is a common lure in fake job and task scams. High pay alone does not prove a scam, so look at other signs too.",
        advice="Check the company independently on its official website and on LinkedIn before sharing anything.",
    ),
    Rule(
        id="task_scam",
        title="Pays you to like, rate or review things",
        category="task_scam",
        severity="medium",
        patterns=_c(
            r"\b(?:like|subscribe|rate|review|follow)\b[^.\n]{0,40}\b(?:earn|get paid|commission|per task)\b"
        ),
        explanation="Task scams pay small amounts at first, then ask you to deposit money to unlock bigger earnings.",
        advice="Never deposit money to unlock earnings. Stop the task and leave the group.",
    ),
    Rule(
        id="sensitive_documents",
        title="Asks for identity or card documents",
        category="job_scam",
        severity="medium",
        patterns=_c(
            r"\b(?:send|share|upload|submit|provide)\b[^.\n]{0,40}\b(?:aadhaar|aadhar|pan card|passport|bank statement|selfie|debit card|credit card|card number)\b"
        ),
        explanation="Real employers collect ID documents only after a verified offer, through official channels. This sign matters most together with others.",
        advice="Do not send documents until you have verified the company and recruiter independently.",
    ),
    Rule(
        id="urgency_pressure",
        title="Uses urgency or time pressure",
        category="other",
        severity="low",
        patterns=_c(
            r"\b(?:urgent(?:ly)?|immediately|right now|last chance|act now|today only|within\s+\d+\s*(?:hours?|hrs?|minutes?|mins?))\b"
        ),
        explanation="Scammers rush you so you cannot think or check. Urgency is common in honest messages too, so it counts for little on its own.",
        advice="Take a pause. A real organization will still be there after you verify.",
    ),
]
