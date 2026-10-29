from typing import Literal

from pydantic import BaseModel, Field

RiskLabel = Literal[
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
