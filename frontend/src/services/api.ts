const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5000'

export type HealthResponse = {
  status: string
  service: string
  database: string
  time: string
}

export async function getHealth(): Promise<HealthResponse> {
  const res = await fetch(`${API_URL}/api/health`)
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
  id: string | null
  saved: boolean
  risk_label: 'high_concern' | 'caution' | 'no_significant_indicators' | 'unable_to_determine'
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

export async function analyzeUrl(url: string): Promise<AnalysisResult> {
  let res: Response
  try {
    res = await fetch(`${API_URL}/api/analyses/url`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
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
