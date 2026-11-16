import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  disputeReport,
  getMyCommunityReports,
  getRecentReports,
  lookupIndicator,
  type IndicatorType,
  type MyCommunityReport,
  type PublicReport,
} from '../services/api'
import { CATEGORY_LABELS, STATUS_LABELS, TYPE_LABELS } from '../community/labels'

const PLACEHOLDER: Record<IndicatorType, string> = {
  url: 'https://example.com/page',
  phone: '98765 43210',
  upi: 'name@bank',
  email: 'name@example.com',
}

const inputClass = 'mt-1 w-full rounded-md border border-slate-700 bg-navy-950 p-2.5 text-sm focus:border-cyan-400 focus:outline-none'

export default function Community() {
  const { user } = useAuth()

  const [lookType, setLookType] = useState<IndicatorType>('url')
  const [lookValue, setLookValue] = useState('')
  const [looking, setLooking] = useState(false)
  const [lookError, setLookError] = useState<string | null>(null)
  const [lookResult, setLookResult] = useState<{ matched: boolean; reportCount: number } | null>(null)

  const [items, setItems] = useState<PublicReport[]>([])
  const [page, setPage] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [listLoading, setListLoading] = useState(true)
  const [listError, setListError] = useState<string | null>(null)

  const [mine, setMine] = useState<MyCommunityReport[]>([])

  const [openId, setOpenId] = useState<string | null>(null)
  const [reason, setReason] = useState('')
  const [disputeMsg, setDisputeMsg] = useState<{ ok: boolean; text: string } | null>(null)

  useEffect(() => {
    let alive = true
    getRecentReports(0)
      .then((r) => {
        if (!alive) return
        setItems(r.items)
        setHasMore(r.hasMore)
      })
      .catch(() => alive && setListError('Could not load community reports right now.'))
      .finally(() => alive && setListLoading(false))
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    if (!user) return
    getMyCommunityReports().then((r) => setMine(r.items)).catch(() => setMine([]))
  }, [user])

  async function loadMore() {
    const next = page + 1
    setListLoading(true)
    try {
      const r = await getRecentReports(next)
      setItems((prev) => [...prev, ...r.items])
      setHasMore(r.hasMore)
      setPage(next)
    } catch {
      setListError('Could not load more reports.')
    } finally {
      setListLoading(false)
    }
  }

  async function doLookup(e: React.FormEvent) {
    e.preventDefault()
    setLooking(true)
    setLookError(null)
    setLookResult(null)
    try {
      setLookResult(await lookupIndicator(lookType, lookValue))
    } catch (err) {
      setLookError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setLooking(false)
    }
  }

  async function sendDispute(id: string) {
    setDisputeMsg(null)
    try {
      const r = await disputeReport(id, reason)
      setDisputeMsg({ ok: true, text: r.message })
      setReason('')
      setOpenId(null)
    } catch (err) {
      setDisputeMsg({ ok: false, text: err instanceof Error ? err.message : 'Something went wrong.' })
    }
  }

  return (
    <section className="mx-auto max-w-5xl px-6 py-10">
      <p className="text-sm text-cyan-glow">🤝 Community Watch</p>
      <h1 className="mt-1 text-4xl font-extrabold leading-tight">Report it. <span className="text-gradient">Protect others.</span></h1>
      <p className="mt-3 max-w-2xl text-slate-300">
        Tell us about a suspicious link, phone number, UPI ID or email. Moderators review every report before anything is shown, and you can look up whether others have reported something.
      </p>

      <div className="mt-5 rounded-xl border border-cyan-glow/30 bg-cyan-glow/5 p-4 text-sm text-slate-200">
        <p className="font-semibold text-cyan-glow">How we keep this fair and private</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Only moderator-approved reports about <strong>websites</strong> are listed, and the address is written safely, like example[.]com.</li>
          <li><strong>Phone numbers, UPI IDs and emails are never shown.</strong> They are stored only as protected codes, and you can only look them up.</li>
          <li>Reporters are never named. A listing is a community report, <strong>not proof</strong> of wrongdoing, and it never accuses a person.</li>
          <li>Anyone logged in can ask for a correction or removal.</li>
        </ul>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link to="/community/report" className="rounded-lg bg-electric px-5 py-2.5 font-semibold hover:bg-blue-500">Report something</Link>
        <Link to="/analyze" className="rounded-lg border border-white/20 px-5 py-2.5 hover:border-cyan-glow hover:text-cyan-glow">Check a link or message</Link>
      </div>

      <form onSubmit={doLookup} className="glow-card mt-8 rounded-xl border border-white/10 bg-navy-900/70 p-5">
        <h2 className="text-lg font-semibold">Look something up</h2>
        <p className="mt-1 text-xs text-slate-500">We compare what you type with approved reports using a protected code. Lookups are not saved.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-[12rem_1fr_auto]">
          <div>
            <label htmlFor="look-type" className="block text-sm text-slate-300">Type</label>
            <select id="look-type" value={lookType} onChange={(e) => { setLookType(e.target.value as IndicatorType); setLookResult(null) }} className={inputClass}>
              {(Object.keys(TYPE_LABELS) as IndicatorType[]).map((t) => (<option key={t} value={t}>{TYPE_LABELS[t]}</option>))}
            </select>
          </div>
          <div>
            <label htmlFor="look-value" className="block text-sm text-slate-300">Value</label>
            <input id="look-value" value={lookValue} onChange={(e) => setLookValue(e.target.value)} maxLength={300} placeholder={PLACEHOLDER[lookType]} className={inputClass} />
          </div>
          <div className="flex items-end">
            <button type="submit" disabled={looking || lookValue.trim().length < 3} className="rounded-md bg-electric px-5 py-2.5 text-sm font-medium hover:bg-blue-500 disabled:opacity-50">
              {looking ? 'Looking…' : 'Look up'}
            </button>
          </div>
        </div>
        {lookError && <p role="alert" className="mt-3 rounded-md border border-red-500 bg-red-500/10 p-3 text-sm text-red-300">{lookError}</p>}
        {lookResult && (
          <div role="status" className={`mt-3 rounded-md border p-3 text-sm ${lookResult.matched ? 'border-amber-500 bg-amber-500/10 text-amber-200' : 'border-slate-600 bg-slate-500/10 text-slate-200'}`}>
            {lookResult.matched
              ? `Moderators approved ${lookResult.reportCount} community report${lookResult.reportCount === 1 ? '' : 's'} about this. Treat it with caution. This is a warning sign, not proof.`
              : 'No approved community reports were found. This does not mean it is safe, because many scams are never reported.'}
          </div>
        )}
      </form>

      <h2 className="mt-10 text-xl font-semibold">Recently reviewed website reports</h2>
      {disputeMsg && (
        <p role={disputeMsg.ok ? 'status' : 'alert'} className={`mt-3 rounded-md border p-3 text-sm ${disputeMsg.ok ? 'border-cyan-500 bg-cyan-500/10 text-cyan-300' : 'border-red-500 bg-red-500/10 text-red-300'}`}>{disputeMsg.text}</p>
      )}
      {listError && <p role="alert" className="mt-3 text-sm text-red-300">{listError}</p>}
      {!listLoading && !listError && items.length === 0 && (
        <p className="mt-3 text-slate-400">No website reports have been approved yet. Be the first to report something suspicious.</p>
      )}
      <ul className="mt-4 space-y-3">
        {items.map((r) => (
          <li key={r.id} className="rounded-xl border border-white/10 bg-navy-900/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="break-all font-mono text-sm text-cyan-200">{r.display}</p>
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs">{CATEGORY_LABELS[r.category]}</span>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              Reported as suspicious by {r.reportCount} {r.reportCount === 1 ? 'person' : 'people'} · reviewed by a moderator · {new Date(r.reviewedAt).toLocaleDateString()} · not independently verified
            </p>
            {user ? (
              openId === r.id ? (
                <div className="mt-3">
                  <label htmlFor={`reason-${r.id}`} className="block text-sm text-slate-300">Why should this be corrected or removed?</label>
                  <textarea id={`reason-${r.id}`} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} rows={2} className={inputClass} />
                  <div className="mt-2 flex gap-2">
                    <button type="button" onClick={() => sendDispute(r.id)} className="rounded-md bg-electric px-3 py-1.5 text-xs font-medium hover:bg-blue-500">Send request</button>
                    <button type="button" onClick={() => setOpenId(null)} className="rounded-md border border-white/20 px-3 py-1.5 text-xs">Cancel</button>
                  </div>
                </div>
              ) : (
                <button type="button" onClick={() => { setOpenId(r.id); setDisputeMsg(null) }} className="mt-3 text-xs text-cyan-glow underline">Request correction or removal</button>
              )
            ) : (
              <p className="mt-3 text-xs text-slate-500"><Link to="/login" className="text-cyan-glow underline">Log in</Link> to request a correction or removal.</p>
            )}
          </li>
        ))}
      </ul>
      {hasMore && (
        <button type="button" onClick={loadMore} disabled={listLoading} className="mt-4 rounded-md border border-white/20 px-4 py-2 text-sm hover:border-cyan-glow disabled:opacity-50">
          {listLoading ? 'Loading…' : 'Show more'}
        </button>
      )}

      {user && (
        <div className="mt-10">
          <h2 className="text-xl font-semibold">My reports</h2>
          {mine.length === 0 ? (
            <p className="mt-3 text-sm text-slate-400">You have not reported anything yet.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {mine.map((m) => (
                <li key={m.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-white/10 bg-navy-900/70 px-4 py-3 text-sm">
                  <span className={`rounded border px-2 py-0.5 text-xs ${STATUS_LABELS[m.status].style}`}>{STATUS_LABELS[m.status].text}</span>
                  <span className="text-slate-300">{TYPE_LABELS[m.indicatorType]}</span>
                  <span className="font-mono text-xs text-slate-400">{m.display}</span>
                  <span className="text-xs text-slate-500">{new Date(m.createdAt).toLocaleDateString()}</span>
                  {m.note && <span className="w-full text-xs text-slate-400">Moderator note: {m.note}</span>}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <p className="mt-10 text-xs text-slate-500">
        Community reports are opinions from users, reviewed by moderators but not independently verified. Please don't use them to harass anyone. If you were scammed, use the Emergency page and report at cybercrime.gov.in.
      </p>
    </section>
  )
}
