import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import LoginPrompt from '../components/LoginPrompt'
import { submitCommunityReport, type CommunityCategory, type IndicatorType } from '../services/api'
import { CATEGORY_LABELS, TYPE_LABELS } from '../community/labels'

const PLACEHOLDER: Record<IndicatorType, string> = {
  url: 'https://example.com/page',
  phone: '98765 43210',
  upi: 'name@bank',
  email: 'name@example.com',
}

const inputClass = 'mt-1 w-full rounded-md border border-slate-700 bg-navy-950 p-2.5 text-sm focus:border-cyan-400 focus:outline-none'

export default function CommunityReport() {
  const { user, loading: authLoading } = useAuth()
  const [category, setCategory] = useState<CommunityCategory>('phishing_link')
  const [type, setType] = useState<IndicatorType>('url')
  const [value, setValue] = useState('')
  const [description, setDescription] = useState('')
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)

  if (authLoading) return <section className="mx-auto max-w-2xl px-6 py-10 text-slate-400">Loading…</section>
  if (!user) return <LoginPrompt title="Report something" />

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const r = await submitCommunityReport({ category, type, value, description, consent })
      setDone(r.message)
      setValue('')
      setDescription('')
      setConsent(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="mx-auto max-w-2xl px-6 py-10">
      <Link to="/community" className="text-sm text-cyan-glow hover:underline">← Community Watch</Link>
      <h1 className="mt-3 text-3xl font-bold">Report something <span className="text-gradient">suspicious</span></h1>
      <p className="mt-2 text-sm text-slate-300">
        Only report things you have seen yourself. If you lost money, use the <Link to="/emergency" className="text-cyan-glow underline">Emergency page</Link> and call 1930 first.
      </p>

      {done && (
        <div role="status" className="mt-5 rounded-md border border-cyan-500 bg-cyan-500/10 p-4 text-sm text-cyan-200">
          {done}
          <div className="mt-2"><button type="button" onClick={() => setDone(null)} className="text-cyan-glow underline">Report another</button></div>
        </div>
      )}

      {!done && (
        <form onSubmit={submit} className="glow-card mt-6 space-y-4 rounded-xl border border-white/10 bg-navy-900/70 p-5">
          <div>
            <label htmlFor="cat" className="block text-sm text-slate-300">What kind of scam does it look like?</label>
            <select id="cat" value={category} onChange={(e) => setCategory(e.target.value as CommunityCategory)} className={inputClass}>
              {(Object.keys(CATEGORY_LABELS) as CommunityCategory[]).map((c) => (<option key={c} value={c}>{CATEGORY_LABELS[c]}</option>))}
            </select>
          </div>
          <div>
            <label htmlFor="type" className="block text-sm text-slate-300">What are you reporting?</label>
            <select id="type" value={type} onChange={(e) => setType(e.target.value as IndicatorType)} className={inputClass}>
              {(Object.keys(TYPE_LABELS) as IndicatorType[]).map((t) => (<option key={t} value={t}>{TYPE_LABELS[t]}</option>))}
            </select>
          </div>
          <div>
            <label htmlFor="val" className="block text-sm text-slate-300">{TYPE_LABELS[type]}</label>
            <input id="val" value={value} onChange={(e) => setValue(e.target.value)} maxLength={300} required placeholder={PLACEHOLDER[type]} className={inputClass} />
            {type !== 'url' && <p className="mt-1 text-xs text-slate-500">This is never shown publicly. It is stored only as a protected code, so people can look it up.</p>}
          </div>
          <div>
            <label htmlFor="desc" className="block text-sm text-slate-300">What happened? (optional, up to 500 characters)</label>
            <textarea id="desc" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} rows={4} className={inputClass} />
            <p className="mt-1 text-xs text-slate-500">Please don't include names, passwords, OTPs, or other people's personal details. Long numbers and email addresses are hidden automatically.</p>
          </div>
          <div className="flex gap-3">
            <input id="consent" type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-4 w-4 accent-cyan-400" />
            <label htmlFor="consent" className="text-sm text-slate-200">
              I understand that moderators will review my report, that it is not published under my name, and that I should only report things I have seen myself.
            </label>
          </div>
          {error && <p role="alert" className="rounded-md border border-red-500 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
          <button type="submit" disabled={busy || !consent || value.trim().length < 3} className="rounded-md bg-electric px-5 py-2.5 font-medium hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50">
            {busy ? 'Sending…' : 'Send report'}
          </button>
        </form>
      )}
    </section>
  )
}
