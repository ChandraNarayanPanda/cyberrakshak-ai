import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      await register(name, email, password)
      navigate('/dashboard')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="mx-auto max-w-md px-6 py-14">
      <h1 className="text-3xl font-bold">Create your <span className="text-gradient">account</span></h1>
      <p className="mt-2 text-sm text-slate-400">An account lets you keep a private history of your checks. You can still analyze without one.</p>
      <form onSubmit={submit} className="glow-card mt-6 space-y-4 rounded-xl border border-white/10 bg-navy-900/70 p-6">
        <div>
          <label htmlFor="name" className="block text-sm text-slate-300">Name</label>
          <input id="name" required maxLength={60} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-md border border-slate-700 bg-navy-950 p-2.5 focus:border-cyan-400 focus:outline-none" />
        </div>
        <div>
          <label htmlFor="email" className="block text-sm text-slate-300">Email</label>
          <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-md border border-slate-700 bg-navy-950 p-2.5 focus:border-cyan-400 focus:outline-none" />
        </div>
        <div>
          <label htmlFor="password" className="block text-sm text-slate-300">Password (at least 8 characters)</label>
          <input id="password" type="password" required minLength={8} maxLength={128} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full rounded-md border border-slate-700 bg-navy-950 p-2.5 focus:border-cyan-400 focus:outline-none" />
        </div>
        {error && <p role="alert" className="rounded-md border border-red-500 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
        <p className="text-xs text-slate-400">
          By creating an account you agree to the <Link to="/terms" className="text-cyan-glow underline">Terms of Use</Link> and
          confirm you have read the <Link to="/privacy" className="text-cyan-glow underline">Privacy Policy</Link>.
          If you are under 18, please ask a parent or guardian first.
        </p>
        <button type="submit" disabled={loading} className="w-full rounded-md bg-electric py-2.5 font-medium hover:bg-blue-500 disabled:opacity-50">
          {loading ? 'Creating…' : 'Create account'}
        </button>
        <p className="text-center text-sm text-slate-400">Already have an account? <Link to="/login" className="text-cyan-glow underline">Log in</Link></p>
      </form>
    </section>
  )
}

