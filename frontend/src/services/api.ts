// Production: same-origin "/api/..." (vercel.json forwards it to the backend), so the
// login cookie is first-party and the CSRF Origin check sees our own site.
// Development: the backend on port 5000, unless VITE_API_URL says otherwise.
const API_URL = import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:5000')

export type HealthResponse = {
  status: string
  service: string
  database: string
  analysis?: 'available' | 'unavailable'
  time: string
}

export async function getHealth(): Promise<HealthResponse> {
  const res = await fetch(`${API_URL}/api/health`, { signal: AbortSignal.timeout(8000), cache: 'no-store' })
  if (!res.ok) throw new Error('Backend returned an error')
  return res.json()
}

export type Finding = {
  rule_id: string
  title: string
  category: string
  severity: 'high' | 'medium' | 'low'
  evidence: string[]
  explanation: string
  advice: string
  source: string
}

export type AnalysisResult = {
  analysis_type?: string
  id: string | null
  saved: boolean
  risk_label: 'flagged_unsafe' | 'high_concern' | 'caution' | 'no_significant_indicators' | 'unable_to_determine'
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

export async function analyzeText(text: string): Promise<AnalysisResult> {
  let res: Response
  try {
    res = await fetch(`${API_URL}/api/analyses`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    })
  } catch {
    throw new Error('Could not reach the server. No result was produced, so please do not assume the message is safe.')
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.error ?? 'Something went wrong. Please try again.')
  }
  return data
}

export async function analyzeUrl(url: string, checkReputation = false): Promise<AnalysisResult & Partial<UrlExtras>> {
  let res: Response
  try {
    res = await fetch(`${API_URL}/api/analyses/url`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, check_reputation: checkReputation }),
    })
  } catch {
    throw new Error('Could not reach the server. No result was produced, so please do not assume the link is safe.')
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.error ?? 'Something went wrong. Please try again.')
  }
  return data
}


export type User = { id: string; displayName: string; email: string; role: string; emailVerified?: boolean }

async function call<T>(path: string, options: RequestInit = {}): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      ...options,
    })
  } catch {
    throw new Error('Could not reach the server. Please try again.')
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error ?? 'Something went wrong. Please try again.')
  return data as T
}

export const getMe = () => call<{ user: User | null }>('/api/auth/me')

export const registerUser = (displayName: string, email: string, password: string) =>
  call<{ user: User }>('/api/auth/register', { method: 'POST', body: JSON.stringify({ displayName, email, password }) })

export const loginUser = (email: string, password: string) =>
  call<{ user: User }>('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) })

export const logoutUser = () => call<{ ok: boolean }>('/api/auth/logout', { method: 'POST' })

export type ReportSummary = {
  id: string
  inputType: 'text' | 'url' | 'job' | 'qr' | 'screenshot'
  riskLabel: AnalysisResult['risk_label']
  categories: string[]
  findings: { title: string; severity: 'high' | 'medium' | 'low' }[]
  createdAt: string
  expiresAt: string
}

export const getMyReports = () => call<{ reports: ReportSummary[] }>('/api/analyses/mine')

export const deleteReport = (id: string) => call<{ ok: boolean }>(`/api/analyses/${id}`, { method: 'DELETE' })

export type JobClaim = { label: string; value: string; source: 'you_entered' | 'found_in_text' }
export type JobCheck = { name: string; status: 'no_issue_found' | 'concern' | 'not_checked'; detail: string }
export type JobExtras = { claims: JobClaim[]; checks: JobCheck[]; missing_evidence: string[]; checklist: string[] }

export type JobInput = {
  description: string
  company_name?: string
  job_title?: string
  recruiter_email?: string
  job_url?: string
}

export const analyzeJob = (input: JobInput) =>
  call<AnalysisResult & JobExtras>('/api/analyses/job', { method: 'POST', body: JSON.stringify(input) })


export type Preferences = { retentionDays: 7 | 30 | 90; saveReports: boolean }

export type Summary = {
  total: number
  last7Days: number
  byRisk: Record<string, number>
  byType: Record<string, number>
  byCategory: { name: string; count: number }[]
  daily: { date: string; count: number }[]
  recent: ReportSummary[]
  preferences: Preferences
}

export const getSummary = () => call<Summary>('/api/me/summary')

export const updatePreferences = (p: Partial<Preferences>) =>
  call<{ preferences: Preferences }>('/api/me/preferences', { method: 'PATCH', body: JSON.stringify(p) })

export const exportMyData = () => call<Record<string, unknown>>('/api/me/export')

export const deleteAllReports = () => call<{ ok: boolean; deleted: number }>('/api/me/reports', { method: 'DELETE' })

export const deleteAccount = (password: string) =>
  call<{ ok: boolean }>('/api/me', { method: 'DELETE', body: JSON.stringify({ password }) })

export type DecodedItem = { kind: string; raw: string; details: Record<string, string> }

export async function analyzeQr(file: File, contextReceive: boolean): Promise<AnalysisResult & { decoded: DecodedItem[] }> {
  const form = new FormData()
  form.append('image', file)
  form.append('context_receive', contextReceive ? 'true' : 'false')
  let res: Response
  try {
    res = await fetch(`${API_URL}/api/analyses/qr`, { method: 'POST', credentials: 'include', body: form })
  } catch {
    throw new Error('Could not reach the server. No result was produced, so please do not assume the QR code is safe.')
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error ?? 'Something went wrong. Please try again.')
  return data
}


export type ScreenshotExtras = { extracted_text: string; ocr: { lines: number; confidence: number; engine: string } }

export async function analyzeScreenshot(file: File): Promise<AnalysisResult & ScreenshotExtras> {
  const form = new FormData()
  form.append('image', file)
  let res: Response
  try {
    res = await fetch(`${API_URL}/api/analyses/screenshot`, { method: 'POST', credentials: 'include', body: form })
  } catch {
    throw new Error('Could not reach the server. No result was produced, so please do not assume the message is safe.')
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error ?? 'Something went wrong. Please try again.')
  return data
}



export type Reputation = {
  provider: string
  status: 'match' | 'no_match' | 'not_requested' | 'not_configured' | 'unavailable' | 'rate_limited' | 'skipped'
  checked_at: string | null
  detail: string
  threat_types: string[]
}

export type UrlExtras = { host: string | null; reputation: Reputation | null }


export type FeedbackRating = 'helpful' | 'too_cautious' | 'missed_something' | 'unclear'

export const sendFeedback = (id: string, rating: FeedbackRating, note: string) =>
  call<{ ok: boolean }>(`/api/analyses/${id}/feedback`, { method: 'POST', body: JSON.stringify({ rating, note }) })

export type CommunityCategory = 'phishing_link' | 'fake_job' | 'impersonation' | 'scam_message' | 'scam_number' | 'payment_request'
export type IndicatorType = 'url' | 'phone' | 'upi' | 'email'
export type ReportStatus = 'pending' | 'approved' | 'rejected' | 'removed'

export type PublicReport = { id: string; category: CommunityCategory; display: string; reportCount: number; reviewedAt: string }
export type MyCommunityReport = { id: string; category: CommunityCategory; indicatorType: IndicatorType; display: string; status: ReportStatus; note: string; createdAt: string }

export const getRecentReports = (page: number) => call<{ items: PublicReport[]; hasMore: boolean }>(`/api/community/recent?page=${page}`)

export const lookupIndicator = (type: IndicatorType, value: string) =>
  call<{ matched: boolean; reportCount: number }>('/api/community/lookup', { method: 'POST', body: JSON.stringify({ type, value }) })

export type NewCommunityReport = { category: CommunityCategory; type: IndicatorType; value: string; description: string; consent: boolean }

export const submitCommunityReport = (payload: NewCommunityReport) =>
  call<{ ok: boolean; message: string }>('/api/community/reports', { method: 'POST', body: JSON.stringify(payload) })

export const getMyCommunityReports = () => call<{ items: MyCommunityReport[] }>('/api/community/mine')

export const disputeReport = (id: string, reason: string) =>
  call<{ ok: boolean; message: string }>(`/api/community/reports/${id}/dispute`, { method: 'POST', body: JSON.stringify({ reason }) })

export type AdminStats = {
  users: number
  analyses: number
  reports: Record<string, number>
  disputed: number
  feedback: Record<string, number>
  feedbackMistakes: { inputType: string; rating: string; count: number }[]
}

export type AdminItem = {
  id: string
  category: CommunityCategory
  indicatorType: IndicatorType
  display: string
  description: string
  reportCount: number
  status: ReportStatus
  createdAt: string
  reviewedAt: string | null
  moderationNote: string
  disputes: { reason: string; createdAt: string }[]
}

export type AdminView = 'pending' | 'disputed' | 'reviewed'
export type ModerationAction = 'approve' | 'reject' | 'remove' | 'dismiss_disputes'

export const adminStats = () => call<AdminStats>('/api/admin/stats')
export const adminQueue = (view: AdminView) => call<{ items: AdminItem[] }>(`/api/admin/queue?view=${view}`)
export const adminModerate = (id: string, action: ModerationAction, note: string) =>
  call<{ ok: boolean; status: ReportStatus }>(`/api/admin/reports/${id}/moderate`, { method: 'POST', body: JSON.stringify({ action, note }) })
export const adminAudit = () => call<{ items: { id: string; admin: string; action: string; targetType: string; note: string; createdAt: string }[] }>('/api/admin/audit')


export const verifyEmail = (token: string) => call<{ ok: boolean }>('/api/auth/verify-email', { method: 'POST', body: JSON.stringify({ token }) })
export const resendVerification = () => call<{ ok: boolean; message: string }>('/api/auth/resend-verification', { method: 'POST' })
export const forgotPassword = (email: string) => call<{ ok: boolean; message: string }>('/api/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) })
export const resetPassword = (token: string, password: string) => call<{ ok: boolean }>('/api/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, password }) })
export const changePassword = (currentPassword: string, newPassword: string) => call<{ ok: boolean }>('/api/auth/change-password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) })
export const logoutAll = () => call<{ ok: boolean }>('/api/auth/logout-all', { method: 'POST' })
