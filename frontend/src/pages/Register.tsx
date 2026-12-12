import { useState } from 'react'
import { Link } from 'react-router-dom'
import PasswordInput from '../components/PasswordInput'
import RecoveryCode from '../components/RecoveryCode'
import { useAuth } from '../context/AuthContext'
import { errorText } from '../utils/errorText'

const inputClass = 'mt-1 w-full rounded-md border border-slate-700 bg-navy-950 p-2.5 focus:border-cyan-400 focus:outline-none'

export default function Register() {
  const { register } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [recoveryCode, setRecoveryCode] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      setRecoveryCode(await register(name, email, password))
    } catch (err) {
      setError(errorText(err))
    } finally {
      setLoading(false)
    }
  }

  if (recoveryCode) {
    return (
      <section className="mx-auto max-w-md px-6 py-14">
        <h1 className="text-3xl font-bold">You're <span className="text-gradient">all set</span></h1>
        <p role="status" className="mt-2 text-slate-300">Your account is ready and you are logged in.</p>
        <div className="mt-6"><RecoveryCode code={recoveryCode} /></div>
        <Link to="/dashboard" className="mt-5 block rounded-md bg-electric py-2.5 text-center font-medium hover:bg-blue-500">I saved it, open my dashboard</Link>
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-md px-6 py-14">
      <h1 className="text-3xl font-bold">Create your <span className="text-gradient">account</span></h1>
      <p className="mt-2 text-sm text-slate-400">An account keeps your history behind a password. You can still run every check without one.</p>
      <form onSubmit={submit} className="glow-card mt-6 space-y-4 rounded-xl border border-white/10 bg-navy-900/70 p-6">
        <div>
          <label htmlFor="name" className="block text-sm text-slate-300">Name</label>
          <input id="name" required maxLength={60} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label htmlFor="email" className="block text-sm text-slate-300">Email</label>
          <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
        </div>
        <PasswordInput id="password" label="Password (at least 8 characters)" value={password} onChange={setPassword} autoComplete="new-password" />
        <p className="rounded-md bg-white/5 p-3 text-xs text-slate-300">
          🔒 Your account and history stay in this browser, not in a cloud. Checks you already ran here move into your account.
        </p>
        {error && <p role="alert" className="rounded-md border border-red-500 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
        <p className="text-xs text-slate-400">
          By creating an account you agree to the <Link to="/terms" className="text-cyan-glow underline">Terms of Use</Link> and
          confirm you have read the <Link to="/privacy" className="text-cyan-glow underline">Privacy Policy</Link>.
        </p>
        <button type="submit" disabled={loading} className="w-full rounded-md bg-electric py-2.5 font-medium hover:bg-blue-500 disabled:opacity-50">
          {loading ? 'Creating…' : 'Create account'}
        </button>
        <p className="text-center text-sm text-slate-400">Already have an account? <Link to="/login" className="text-cyan-glow underline">Log in</Link></p>
      </form>
    </section>
  )
}
