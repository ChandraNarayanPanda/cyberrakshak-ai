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