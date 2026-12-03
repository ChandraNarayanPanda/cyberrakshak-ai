import { useServiceStatus } from '../context/ServiceStatusContext'

// Small status line on the home page. It reports whether checks can run; it never rates content.
export default function BackendStatus() {
  const { state } = useServiceStatus()

  const view = {
    checking: { dot: 'bg-slate-400', text: 'Checking service status…', style: 'text-slate-400' },
    ok: { dot: 'bg-emerald-400', text: 'Checking service is online', style: 'text-cyan-300' },
    degraded: { dot: 'bg-amber-400', text: 'Checking service is not answering. Checks may fail.', style: 'text-amber-300' },
    down: { dot: 'bg-red-400', text: 'Server unreachable. Checks cannot run right now.', style: 'text-red-300' },
  }[state]

  return (
    <span role="status" className={`inline-flex items-center gap-2 text-sm ${view.style}`}>
      <span className={`h-2 w-2 rounded-full ${view.dot}`} aria-hidden="true" />
      {view.text}
    </span>
  )
}
