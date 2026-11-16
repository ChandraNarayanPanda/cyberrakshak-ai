import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      await login(email, password)
      navigate('/dashboard')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="mx-auto max-w-md px-6 py-14">
      <h1 className="text-3xl font-bold">Welcome <span className="text-gradient">back</span></h1>
      <form onSubmit={submit} className="glow-card mt-6 space-y-4 rounded-xl border border-white/10 bg-navy-900/70 p-6">
        <div>
          <label htmlFor="email" className="block text-sm text-slate-300">Email</label>
          <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-md border border-slate-700 bg-navy-950 p-2.5 focus:border-cyan-400 focus:outline-none" />
        </div>
        <div>
          <label htmlFor="password" className="block text-sm text-slate-300">Password</label>
          <input id="password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full rounded-md border border-slate-700 bg-navy-950 p-2.5 focus:border-cyan-400 focus:outline-none" />
        </div>
        {error && <p role="alert" className="rounded-md border border-red-500 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
        <button type="submit" disabled={loading} className="w-full rounded-md bg-electric py-2.5 font-medium hover:bg-blue-500 disabled:opacity-50">
          {loading ? 'Logging in…' : 'Log in'}
        </button>
        <p className="text-center text-sm"><Link to="/forgot-password" className="text-cyan-glow underline">Forgot password?</Link></p>
        <p className="text-center text-sm text-slate-400">New here? <Link to="/register" className="text-cyan-glow underline">Create an account</Link></p>
      </form>
    </section>
  )
}


