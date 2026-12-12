import { useState } from 'react'
import { Link } from 'react-router-dom'
import PasswordInput from '../components/PasswordInput'
import RecoveryCode from '../components/RecoveryCode'
import { resetPassword } from '../store/auth'
import { errorText } from '../utils/errorText'

const inputClass = 'mt-1 w-full rounded-md border border-slate-700 bg-navy-950 p-2.5 focus:border-cyan-400 focus:outline-none'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [newCode, setNewCode] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      setNewCode((await resetPassword(email, code, password)).recoveryCode)
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  if (newCode) {
    return (
      <section className="mx-auto max-w-md px-6 py-14">
        <h1 className="text-3xl font-bold">Password <span className="text-gradient">changed</span></h1>
        <p role="status" className="mt-2 text-slate-300">You can log in with your new password. Your old recovery code no longer works, so here is a new one.</p>
        <div className="mt-6"><RecoveryCode code={newCode} /></div>
        <Link to="/login" className="mt-5 block rounded-md bg-electric py-2.5 text-center font-medium hover:bg-blue-500">Log in</Link>
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-md px-6 py-14">
      <h1 className="text-3xl font-bold">Forgot your <span className="text-gradient">password?</span></h1>
      <p className="mt-2 text-sm text-slate-400">Use the recovery code you saved when you created your account to choose a new password.</p>
      <form onSubmit={submit} className="glow-card mt-6 space-y-4 rounded-xl border border-white/10 bg-navy-900/70 p-6">
        <div>
          <label htmlFor="fp-email" className="block text-sm text-slate-300">Email</label>
          <input id="fp-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label htmlFor="fp-code" className="block text-sm text-slate-300">Recovery code</label>
          <input id="fp-code" required autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={40} value={code} onChange={(e) => setCode(e.target.value)} placeholder="XXXXX-XXXXX-XXXXX-XXXXX" className={`${inputClass} font-mono`} />
        </div>
        <PasswordInput id="fp-new" label="New password (at least 8 characters)" value={password} onChange={setPassword} autoComplete="new-password" />
        {error && <p role="alert" className="rounded-md border border-red-500 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
        <button type="submit" disabled={busy} className="w-full rounded-md bg-electric py-2.5 font-medium hover:bg-blue-500 disabled:opacity-50">
          {busy ? 'Saving…' : 'Set new password'}
        </button>
        <p className="text-center text-sm text-slate-400"><Link to="/login" className="text-cyan-glow underline">Back to log in</Link></p>
      </form>
    </section>
  )
}
