import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { resendVerification } from '../services/api'

export default function VerifyBanner() {
  const { user } = useAuth()
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null)

  if (!user || user.emailVerified !== false) return null

  async function resend() {
    setBusy(true)
    setNote(null)
    try {
      const r = await resendVerification()
      setNote({ ok: true, text: r.message })
    } catch (err) {
      setNote({ ok: false, text: err instanceof Error ? err.message : 'Could not send the email.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div role="status" className="border-b border-amber-500/40 bg-amber-500/10 px-4 py-2 text-center text-sm text-amber-100">
      Please verify your email address ({user.email}). Some features, such as community reports, need it.{' '}
      <button type="button" onClick={resend} disabled={busy} className="underline hover:text-white disabled:opacity-50">
        {busy ? 'Sending…' : 'Send a new link'}
      </button>
      {note && <span className={`ml-2 ${note.ok ? 'text-cyan-200' : 'text-red-300'}`}>{note.text}</span>}
    </div>
  )
}
