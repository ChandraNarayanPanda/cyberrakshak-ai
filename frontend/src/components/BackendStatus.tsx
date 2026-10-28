import { useEffect, useState } from 'react'
import { getHealth, type HealthResponse } from '../services/api'

export default function BackendStatus() {
  const [data, setData] = useState<HealthResponse | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    getHealth().then(setData).catch(() => setFailed(true))
  }, [])

  if (failed) {
    return <span className="text-sm text-red-400">● Backend unreachable</span>
  }
  if (!data) {
    return <span className="text-sm text-slate-400">● Checking backend…</span>
  }
  return (
    <span className="text-sm text-cyan-300">
      ● Backend {data.status} · Database {data.database}
    </span>
  )
}