import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import LoginPrompt from '../components/LoginPrompt'
import { changePassword, logoutAll, resendVerification } from '../services/api'

const box = 'rounded-xl border border-white/10 bg-navy-900/70 p-5'
const inputClass = 'mt-1 w-full max-w-sm rounded-md border border-slate-700 bg-navy-950 p-2.5 text-sm focus:border-cyan-400 focus:outline-none'

export default function Security() {
  const { user, loading, logout } = useAuth()
  const navigate = useNavigate()

  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [mailMsg, setMailMsg] = useState<{ ok: boolean; text: string } | null>(null)

  if (loading) return <section className="mx-auto max-w-3xl px-6 py-10 text-slate-400">Loading…</section>
  if (!user) return <LoginPrompt title="Account security" />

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
      setMsg({ ok: true, text: 'Your password was changed. You were signed out on your other devices.' })
      setCurrent('')
      setNext('')
      setConfirm('')
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'Something went wrong.' })
    } finally {
      setBusy(false)
    }
  }

  async function signOutEverywhere() {
    if (!window.confirm('Sign out on every device, including this one?')) return
    try {
      await logoutAll()
      await logout()
      navigate('/login')
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'Something went wrong.' })
    }
  }

  async function resend() {
    setMailMsg(null)
    try {
      setMailMsg({ ok: true, text: (await resendVerification()).message })
    } catch (err) {
      setMailMsg({ ok: false, text: err instanceof Error ? err.message : 'Could not send the email.' })
    }
  }

  return (
    <section className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="text-3xl font-bold">Account <span className="text-gradient">security</span></h1>
      <p className="mt-2 text-slate-300">Keep your account safe. Nobody from CyberRakshak AI will ever ask for your password.</p>

      <div className={`${box} mt-6`}>
        <h2 className="font-semibold">Email address</h2>
        <p className="mt-1 text-sm text-slate-300">
          {user.email} · {user.emailVerified ? <span className="text-cyan-300">Verified ✔</span> : <span className="text-amber-300">Not verified yet</span>}
        </p>
        {!user.emailVerified && (
          <>
            <button type="button" onClick={resend} className="mt-3 rounded-md border border-white/20 px-4 py-2 text-sm hover:border-cyan-glow hover:text-cyan-glow">Send a new verification link</button>
            {mailMsg && <p role="status" className={`mt-2 text-sm ${mailMsg.ok ? 'text-cyan-200' : 'text-red-300'}`}>{mailMsg.text}</p>}
          </>
        )}
      </div>

      <form onSubmit={submitPassword} className={`${box} mt-4`}>
        <h2 className="font-semibold">Change your password</h2>
        <label htmlFor="cur" className="mt-3 block text-sm text-slate-300">Current password</label>
        <input id="cur" type="password" required autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} className={inputClass} />
        <label htmlFor="new" className="mt-3 block text-sm text-slate-300">New password</label>
        <input id="new" type="password" required minLength={8} maxLength={128} autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} className={inputClass} />
        <label htmlFor="conf" className="mt-3 block text-sm text-slate-300">Repeat the new password</label>
        <input id="conf" type="password" required autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={inputClass} />
        <p className="mt-2 text-xs text-slate-500">At least 8 characters. Avoid common passwords and your email name. Changing it signs you out on your other devices.</p>
        {msg && <p role={msg.ok ? 'status' : 'alert'} className={`mt-3 rounded-md border p-3 text-sm ${msg.ok ? 'border-cyan-500 bg-cyan-500/10 text-cyan-200' : 'border-red-500 bg-red-500/10 text-red-300'}`}>{msg.text}</p>}
        <button type="submit" disabled={busy} className="mt-3 rounded-md bg-electric px-5 py-2 text-sm font-medium hover:bg-blue-500 disabled:opacity-50">{busy ? 'Saving…' : 'Change password'}</button>
      </form>

      <div className={`${box} mt-4`}>
        <h2 className="font-semibold">Sign out everywhere</h2>
        <p className="mt-1 text-sm text-slate-300">Use this if you used a shared computer, or think someone else may have your login. Every device, including this one, will be signed out.</p>
        <button type="button" onClick={signOutEverywhere} className="mt-3 rounded-md border border-red-400/60 px-4 py-2 text-sm text-red-200 hover:bg-red-500/10">Sign out on all devices</button>
      </div>
    </section>
  )
}
