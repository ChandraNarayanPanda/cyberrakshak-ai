export type Severity = 'high' | 'medium' | 'low'

export type RiskLabel = 'high_concern' | 'caution' | 'no_significant_indicators' | 'unable_to_determine'

export type Rule = {
  id: string
  title: string
  category: string
  severity: Severity
  patterns: RegExp[]
  explanation: string
  advice: string
  /** Skip a match that follows a negation, such as "never share your OTP". */
  skipIfNegated?: boolean
}

export type Finding = {
  rule_id: string
  title: string
  category: string
  severity: Severity
  evidence: string[]
  explanation: string
  advice: string
  source: string
}

export type InputType = 'text' | 'url' | 'job' | 'qr' | 'screenshot'

/** What every analyzer returns. */
export type EngineResult = {
  analysis_type: InputType
  risk_label: RiskLabel
  summary: string
  categories: string[]
  findings: Finding[]
  not_verified: string[]
  next_steps: string[]
  limitations: string
  engine_version: string
  ml_model: string
  analyzed_at: string
}

export type UrlExtras = { host: string | null }

export type JobClaim = { label: string; value: string; source: 'you_entered' | 'found_in_text' }
export type JobCheck = { name: string; status: 'no_issue_found' | 'concern' | 'not_checked'; detail: string }
export type JobExtras = { claims: JobClaim[]; checks: JobCheck[]; missing_evidence: string[]; checklist: string[] }

export type JobInput = {
  description: string
  company_name?: string | null
  job_title?: string | null
  recruiter_email?: string | null
  job_url?: string | null
}

export type DecodedItem = { kind: string; raw: string; details: Record<string, string> }
export type QrExtras = { decoded: DecodedItem[] }

export type ScreenshotExtras = { extracted_text: string; ocr: { lines: number; confidence: number; engine: string } }
