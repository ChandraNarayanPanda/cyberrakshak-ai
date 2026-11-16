import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { verifyEmail } from '../services/api'

export default function VerifyEmail() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const { refresh } = useAuth()
  const [state, setState] = useState<'working' | 'ok' | 'error'>(token ? 'working' : 'error')
  const [message, setMessage] = useState(token ? '' : 'This link is missing its code. Please use the link from your email.')
  const started = useRef(false)

  useEffect(() => {
    // The link works only once, so make sure we use it only once (React can run effects twice while developing).
    if (!token || started.current) return
    started.current = true
    verifyEmail(token)
      .then(async () => {
        setState('ok')
        await refresh()
      })
      .catch((err) => {
        setState('error')
        setMessage(err instanceof Error ? err.message : 'Something went wrong.')
      })
  }, [token, refresh])

  return (
    <section className="mx-auto max-w-md px-6 py-14">
      <h1 className="text-3xl font-bold">Email <span className="text-gradient">verification</span></h1>
      {state === 'working' && <p className="mt-4 text-slate-300">Checking your link…</p>}
      {state === 'ok' && (
        <div role="status" className="mt-4 rounded-md border border-cyan-500 bg-cyan-500/10 p-4 text-sm text-cyan-200">
          Thank you. Your email address is verified.
          <div className="mt-3"><Link to="/dashboard" className="text-cyan-glow underline">Go to your dashboard</Link></div>
        </div>
      )}
      {state === 'error' && (
        <div role="alert" className="mt-4 rounded-md border border-red-500 bg-red-500/10 p-4 text-sm text-red-300">
          {message}
          <div className="mt-3 text-slate-300">Log in and use <strong>Send a new link</strong> in the yellow bar at the top of the page.</div>
          <div className="mt-2"><Link to="/login" className="text-cyan-glow underline">Log in</Link></div>
        </div>
      )}
    </section>
  )
}
