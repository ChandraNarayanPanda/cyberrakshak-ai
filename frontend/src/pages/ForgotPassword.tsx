import { useState } from 'react'
import { Link } from 'react-router-dom'
import { forgotPassword } from '../services/api'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      setDone((await forgotPassword(email)).message)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="mx-auto max-w-md px-6 py-14">
      <h1 className="text-3xl font-bold">Forgot your <span className="text-gradient">password?</span></h1>
      <p className="mt-2 text-sm text-slate-400">Enter your email address and we will send you a link to choose a new one.</p>

      {done ? (
        <div role="status" className="mt-6 rounded-md border border-cyan-500 bg-cyan-500/10 p-4 text-sm text-cyan-200">
          {done}
          <div className="mt-3"><Link to="/login" className="text-cyan-glow underline">Back to log in</Link></div>
        </div>
      ) : (
        <form onSubmit={submit} className="glow-card mt-6 space-y-4 rounded-xl border border-white/10 bg-navy-900/70 p-6">
          <div>
            <label htmlFor="fp-email" className="block text-sm text-slate-300">Email</label>
            <input id="fp-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-md border border-slate-700 bg-navy-950 p-2.5 focus:border-cyan-400 focus:outline-none" />
          </div>
          {error && <p role="alert" className="rounded-md border border-red-500 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
          <button type="submit" disabled={busy} className="w-full rounded-md bg-electric py-2.5 font-medium hover:bg-blue-500 disabled:opacity-50">
            {busy ? 'Sending…' : 'Send reset link'}
          </button>
          <p className="text-center text-sm text-slate-400"><Link to="/login" className="text-cyan-glow underline">Back to log in</Link></p>
        </form>
      )}
    </section>
  )
}
