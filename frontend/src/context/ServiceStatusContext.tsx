import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { getHealth } from '../services/api'

// checking    - first check still running
// ok          - backend and analysis service answer
// degraded    - backend answers, but the analysis service does not (checks will fail)
// down        - the backend cannot be reached at all
export type ServiceState = 'checking' | 'ok' | 'degraded' | 'down'

type ServiceStatus = {
  state: ServiceState
  database: string | null
  lastChecked: Date | null
  recheck: () => Promise<void>
}

const ServiceStatusContext = createContext<ServiceStatus | null>(null)

const RETRY_MS = 30_000

export function ServiceStatusProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ServiceState>('checking')
  const [database, setDatabase] = useState<string | null>(null)
  const [lastChecked, setLastChecked] = useState<Date | null>(null)
  const busy = useRef(false)

  const recheck = useCallback(async () => {
    if (busy.current) return
    busy.current = true
    try {
      const h = await getHealth()
      setDatabase(h.database)
      // Older backends do not send "analysis"; only an explicit "unavailable" counts as degraded.
      setState(h.analysis === 'unavailable' ? 'degraded' : 'ok')
    } catch {
      setDatabase(null)
      setState('down')
    } finally {
      setLastChecked(new Date())
      busy.current = false
    }
  }, [])

  useEffect(() => {
    void recheck()
    const onOnline = () => void recheck()
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [recheck])

  // While something is wrong, check again every 30 seconds so the message clears by itself.
  useEffect(() => {
    if (state !== 'down' && state !== 'degraded') return
    const t = window.setInterval(() => void recheck(), RETRY_MS)
    return () => window.clearInterval(t)
  }, [state, recheck])

  return (
    <ServiceStatusContext.Provider value={{ state, database, lastChecked, recheck }}>
      {children}
    </ServiceStatusContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useServiceStatus(): ServiceStatus {
  const ctx = useContext(ServiceStatusContext)
  if (!ctx) throw new Error('useServiceStatus must be used inside ServiceStatusProvider')
  return ctx
}
