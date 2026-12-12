import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import PasswordInput from '../components/PasswordInput'
import RecoveryCode from '../components/RecoveryCode'
import { useAuth } from '../context/AuthContext'
import { changePassword, renewRecoveryCode } from '../store/auth'
import { errorText } from '../utils/errorText'

const box = 'rounded-xl border border-white/10 bg-navy-900/70 p-5'

export default function Security() {
  const { user } = useAuth()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const [codePassword, setCodePassword] = useState('')
  const [code, setCode] = useState<string | null>(null)
  const [codeError, setCodeError] = useState<string | null>(null)

  if (!user) return <Navigate to="/login" replace />

  async function submitPassword(e: React.FormEvent) {
    e.preventDefault()
    if (next !== confirm) {
      setMsg({ ok: false, text: 'The two new passwords do not match.' })
      return
    }
    setBusy(true)
    setMsg(null)
    try {
      await changePassword(current, next)
      setMsg({ ok: true, text: 'Your password was changed.' })
      setCurrent('')
      setNext('')
      setConfirm('')
    } catch (err) {
      setMsg({ ok: false, text: errorText(err) })
    } finally {
      setBusy(false)
    }
  }

  async function submitCode(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setCodeError(null)
    try {
      setCode((await renewRecoveryCode(codePassword)).recoveryCode)
      setCodePassword('')
    } catch (err) {
      setCodeError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="text-3xl font-bold">Account <span className="text-gradient">security</span></h1>
      <p className="mt-2 text-slate-300">Nobody from CyberRakshak AI will ever ask for your password.</p>

      <dl className={`${box} mt-6 grid gap-2 text-sm sm:grid-cols-2`}>
        <div><dt className="text-slate-400">Email</dt><dd>{user.email}</dd></div>
        <div><dt className="text-slate-400">Member since</dt><dd>{new Date(user.createdAt).toLocaleDateString()}</dd></div>
      </dl>

      <form onSubmit={submitPassword} className={`${box} mt-4`}>
        <h2 className="font-semibold">Change your password</h2>
        <div className="mt-3 max-w-sm space-y-3">
          <PasswordInput id="cur" label="Current password" value={current} onChange={setCurrent} autoComplete="current-password" />
          <PasswordInput id="new" label="New password" value={next} onChange={setNext} autoComplete="new-password" />
          <PasswordInput id="conf" label="Repeat the new password" value={confirm} onChange={setConfirm} autoComplete="new-password" />
        </div>
        <p className="mt-2 text-xs text-slate-500">At least 8 characters. Avoid common passwords and your email name. A few random words work well.</p>
        {msg && <p role={msg.ok ? 'status' : 'alert'} className={`mt-3 rounded-md border p-3 text-sm ${msg.ok ? 'border-cyan-500 bg-cyan-500/10 text-cyan-200' : 'border-red-500 bg-red-500/10 text-red-300'}`}>{msg.text}</p>}
        <button type="submit" disabled={busy} className="mt-3 rounded-md bg-electric px-5 py-2 text-sm font-medium hover:bg-blue-500 disabled:opacity-50">Change password</button>
      </form>

      <div className="mt-4">
        {code ? (
          <RecoveryCode code={code} />
        ) : (
          <form onSubmit={submitCode} className={box}>
            <h2 className="font-semibold">Recovery code</h2>
            <p className="mt-1 text-sm text-slate-300">Lost your code, or think someone saw it? Make a new one. The old one stops working.</p>
            <div className="mt-3 max-w-sm"><PasswordInput id="code-pw" label="Your password" value={codePassword} onChange={setCodePassword} autoComplete="current-password" /></div>
            {codeError && <p role="alert" className="mt-3 rounded-md border border-red-500 bg-red-500/10 p-3 text-sm text-red-300">{codeError}</p>}
            <button type="submit" disabled={busy} className="mt-3 rounded-md border border-white/20 px-4 py-2 text-sm hover:border-cyan-glow hover:text-cyan-glow disabled:opacity-50">Make a new recovery code</button>
          </form>
        )}
      </div>
    </section>
  )
}
