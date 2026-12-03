import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useServiceStatus } from '../context/ServiceStatusContext'

// A calm, site-wide notice when checks cannot run. It never says anything is "safe".
export default function ServiceBanner() {
  const { state, recheck } = useServiceStatus()
  const [retrying, setRetrying] = useState(false)

  if (state !== 'down' && state !== 'degraded') return null

  async function retry() {
    setRetrying(true)
    await recheck()
    setRetrying(false)
  }

  const text =
    state === 'down'
      ? 'Our server cannot be reached right now, so checks cannot run.'
      : 'The checking service is not answering right now, so checks may fail.'

  return (
    <div role="status" className="border-b border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-sm text-amber-100">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center">
        <span>
          {text} Please do not treat anything as safe until a check works.{' '}
          <Link to="/unavailable" className="underline underline-offset-2 hover:text-white">What can I do?</Link>
        </span>
        <button
          type="button"
          onClick={() => void retry()}
          disabled={retrying}
          className="rounded border border-amber-300/50 px-2.5 py-0.5 text-xs hover:bg-amber-500/20 disabled:opacity-60"
        >
          {retrying ? 'Checking…' : 'Try again'}
        </button>
      </div>
    </div>
  )
}
