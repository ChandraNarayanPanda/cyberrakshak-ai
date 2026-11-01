from typing import Literal

from pydantic import BaseModel, Field

RiskLabel = Literal[
    "flagged_unsafe",
    "high_concern",
    "caution",
    "no_significant_indicators",
    "unable_to_determine",
]


class TextAnalysisRequest(BaseModel):
    text: str = Field(min_length=1, max_length=5000)


class Finding(BaseModel):
    rule_id: str
    title: str
    category: str
    severity: Literal["high", "medium", "low"]
    evidence: list[str]
    explanation: str
    advice: str
    source: str = "rule-engine"


class TextAnalysisResponse(BaseModel):
    analysis_type: Literal["text"] = "text"
    risk_label: RiskLabel
    summary: str
    categories: list[str]
    findings: list[Finding]
    not_verified: list[str]
    next_steps: list[str]
    limitations: str
    engine_version: str
    ml_model: str
    analyzed_at: str


class UrlAnalysisRequest(BaseModel):
    url: str = Field(min_length=4, max_length=2048)


class UrlAnalysisResponse(BaseModel):
    analysis_type: Literal["url"] = "url"
    host: str | None = None
    risk_label: RiskLabel
    summary: str
    categories: list[str]
    findings: list[Finding]
    not_verified: list[str]
    next_steps: list[str]
    limitations: str
    engine_version: str
    ml_model: str
    analyzed_at: str


class JobAnalysisRequest(BaseModel):
    description: str = Field(min_length=15, max_length=5000)
    company_name: str | None = Field(default=None, max_length=120)
    job_title: str | None = Field(default=None, max_length=120)
    recruiter_email: str | None = Field(default=None, max_length=254)
    job_url: str | None = Field(default=None, max_length=2048)


class Claim(BaseModel):
    label: str
    value: str
    source: Literal["you_entered", "found_in_text"]


class Check(BaseModel):
    name: str
    status: Literal["no_issue_found", "concern", "not_checked"]
    detail: str


class JobAnalysisResponse(BaseModel):
    analysis_type: Literal["job"] = "job"
    risk_label: RiskLabel
    summary: str
    categories: list[str]
    findings: list[Finding]
    claims: list[Claim]
    checks: list[Check]
    missing_evidence: list[str]
    checklist: list[str]
    not_verified: list[str]
    next_steps: list[str]
    limitations: str
    engine_version: str
    ml_model: str
    analyzed_at: str


class DecodedItem(BaseModel):
    kind: str
    raw: str
    details: dict[str, str] = Field(default_factory=dict)


class QrAnalysisResponse(BaseModel):
    analysis_type: Literal["qr"] = "qr"
    risk_label: RiskLabel
    summary: str
    categories: list[str]
    findings: list[Finding]
    decoded: list[DecodedItem]
    not_verified: list[str]
    next_steps: list[str]
    limitations: str
    engine_version: str
    ml_model: str
    analyzed_at: str


class OcrInfo(BaseModel):
    lines: int
    confidence: float
    engine: str


class ScreenshotAnalysisResponse(BaseModel):
    analysis_type: Literal["screenshot"] = "screenshot"
    risk_label: RiskLabel
    summary: str
    categories: list[str]
    findings: list[Finding]
    extracted_text: str
    ocr: OcrInfo
    not_verified: list[str]
    next_steps: list[str]
    limitations: str
    engine_version: str
    ml_model: str
    analyzed_at: str



class Reputation(BaseModel):
    provider: str
    status: Literal["match", "no_match", "not_requested", "not_configured", "unavailable", "rate_limited", "skipped"]
    checked_at: str | None = None
    detail: str
    threat_types: list[str] = Field(default_factory=list)


class UrlCheckRequest(UrlAnalysisRequest):
    check_reputation: bool = False


class UrlAnalysisResponseV2(UrlAnalysisResponse):
    reputation: Reputation | None = None
