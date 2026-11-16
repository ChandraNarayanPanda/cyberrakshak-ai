import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { resetPassword } from '../services/api'

export default function ResetPassword() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (password !== confirm) {
      setError('The two passwords do not match.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await resetPassword(token, password)
      setDone(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  if (!token) {
    return (
      <section className="mx-auto max-w-md px-6 py-14">
        <h1 className="text-3xl font-bold">Reset link needed</h1>
        <p className="mt-3 text-slate-300">This page needs the link from your email. You can ask for a new one.</p>
        <Link to="/forgot-password" className="mt-4 inline-block text-cyan-glow underline">Send me a reset link</Link>
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-md px-6 py-14">
      <h1 className="text-3xl font-bold">Choose a <span className="text-gradient">new password</span></h1>

      {done ? (
        <div role="status" className="mt-6 rounded-md border border-cyan-500 bg-cyan-500/10 p-4 text-sm text-cyan-200">
          Your password was changed, and you were signed out on all devices. Please log in with the new one.
          <div className="mt-3"><Link to="/login" className="text-cyan-glow underline">Log in</Link></div>
        </div>
      ) : (
        <form onSubmit={submit} className="glow-card mt-6 space-y-4 rounded-xl border border-white/10 bg-navy-900/70 p-6">
          <div>
            <label htmlFor="rp-pass" className="block text-sm text-slate-300">New password</label>
            <input id="rp-pass" type="password" required minLength={8} maxLength={128} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full rounded-md border border-slate-700 bg-navy-950 p-2.5 focus:border-cyan-400 focus:outline-none" />
            <p className="mt-1 text-xs text-slate-500">At least 8 characters. Avoid common passwords and your email name. A few random words work well.</p>
          </div>
          <div>
            <label htmlFor="rp-confirm" className="block text-sm text-slate-300">Repeat the new password</label>
            <input id="rp-confirm" type="password" required autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="mt-1 w-full rounded-md border border-slate-700 bg-navy-950 p-2.5 focus:border-cyan-400 focus:outline-none" />
          </div>
          {error && <p role="alert" className="rounded-md border border-red-500 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
          <button type="submit" disabled={busy} className="w-full rounded-md bg-electric py-2.5 font-medium hover:bg-blue-500 disabled:opacity-50">
            {busy ? 'Saving…' : 'Save new password'}
          </button>
        </form>
      )}
    </section>
  )
}
