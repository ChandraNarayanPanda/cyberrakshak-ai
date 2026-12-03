import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import {
  adminAudit,
  adminModerate,
  adminQueue,
  adminStats,
  type AdminItem,
  type AdminStats,
  type AdminView,
  type ModerationAction,
} from '../services/api'
import { CATEGORY_LABELS, STATUS_LABELS, TYPE_LABELS } from '../community/labels'

type Tab = 'overview' | AdminView | 'audit'
type AuditRow = { id: string; admin: string; action: string; targetType: string; note: string; createdAt: string }

const TABS: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'pending', label: 'Review queue' },
  { id: 'disputed', label: 'Disputes' },
  { id: 'reviewed', label: 'Reviewed' },
  { id: 'audit', label: 'Audit log' },
]

const RATING_LABEL: Record<string, string> = {
  helpful: 'Helpful',
  too_cautious: 'Too cautious',
  missed_something: 'Missed something',
  unclear: 'Hard to understand',
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-navy-900/70 p-4">
      <p className="text-xs uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 text-3xl font-bold">{value}</p>
    </div>
  )
}

export default function Admin() {
  const { user, loading: authLoading } = useAuth()
  const [tab, setTab] = useState<Tab>('overview')
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [items, setItems] = useState<AdminItem[]>([])
  const [audit, setAudit] = useState<AuditRow[]>([])
  const [notes, setNotes] = useState<Record<string, string>>({})
  // Starts true: the first section loads as soon as an administrator opens the page.
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const isAdmin = !!user && user.role === 'admin'

  // State changes only when the request finishes. Callers that start a new load
  // (switching tabs, after a moderation action) set "loading" themselves.
  const load = useCallback((which: Tab): Promise<void> => {
    const request =
      which === 'overview'
        ? adminStats().then(setStats)
        : which === 'audit'
          ? adminAudit().then((r) => setAudit(r.items))
          : adminQueue(which).then((r) => setItems(r.items))
    return request
      .then(
        () => setError(null),
        (err: unknown) => setError(err instanceof Error ? err.message : 'Could not load this section.'),
      )
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (isAdmin) void load(tab)
  }, [isAdmin, tab, load])

  function openTab(next: Tab) {
    if (next === tab) return
    setLoading(true)
    setError(null)
    setMessage(null)
    setTab(next)
  }

  if (authLoading) return <section className="mx-auto max-w-5xl px-6 py-10 text-slate-400">Loading…</section>
  if (!isAdmin) {
    return (
      <section className="mx-auto max-w-3xl px-6 py-14">
        <h1 className="text-3xl font-bold">Administrator area</h1>
        <p className="mt-3 text-slate-300">You do not have access to this page.</p>
      </section>
    )
  }

  async function act(id: string, action: ModerationAction) {
    setMessage(null)
    setError(null)
    try {
      await adminModerate(id, action, notes[id] ?? '')
      setMessage('Done. The action was recorded in the audit log.')
      setNotes((n) => ({ ...n, [id]: '' }))
      setLoading(true)
      await load(tab)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not complete that action.')
    }
  }

  const btn = 'rounded-md px-3 py-1.5 text-xs font-medium'

  return (
    <section className="mx-auto max-w-5xl px-6 py-10">
      <h1 className="text-3xl font-bold">Administrator <span className="text-gradient">dashboard</span></h1>
      <p className="mt-1 text-sm text-slate-400">Every action here is recorded in the audit log. Access is checked on the server.</p>

      <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Admin sections">
        {TABS.map((t) => (
          <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => openTab(t.id)} className={`rounded-md px-4 py-2 text-sm font-medium ${tab === t.id ? 'bg-electric text-white' : 'border border-slate-700 text-slate-300 hover:text-white'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {message && <p role="status" className="mt-4 rounded-md border border-cyan-500 bg-cyan-500/10 p-3 text-sm text-cyan-200">{message}</p>}
      {error && <p role="alert" className="mt-4 rounded-md border border-red-500 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
      {loading && <p className="mt-4 text-sm text-slate-400">Loading…</p>}

      {tab === 'overview' && stats && (
        <div className="mt-6">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Registered users" value={stats.users} />
            <Stat label="Saved checks" value={stats.analyses} />
            <Stat label="Reports waiting" value={stats.reports.pending ?? 0} />
            <Stat label="Disputes to review" value={stats.disputed} />
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <Stat label="Reports approved" value={stats.reports.approved ?? 0} />
            <Stat label="Reports not published" value={stats.reports.rejected ?? 0} />
            <Stat label="Reports removed" value={stats.reports.removed ?? 0} />
          </div>

          <div className="mt-6 rounded-xl border border-white/10 bg-navy-900/70 p-5">
            <h2 className="font-semibold">User feedback on results</h2>
            <p className="mt-1 text-xs text-slate-500">Real counts from the feedback button. Use them to see where the checker needs work, not as an accuracy score.</p>
            {Object.keys(stats.feedback).length === 0 ? (
              <p className="mt-3 text-sm text-slate-400">No feedback has been sent yet.</p>
            ) : (
              <>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2 text-sm">
                  {Object.entries(stats.feedback).map(([k, v]) => (
                    <li key={k} className="flex justify-between rounded-md bg-white/5 px-3 py-2"><span>{RATING_LABEL[k] ?? k}</span><span className="text-slate-400">{v}</span></li>
                  ))}
                </ul>
                {stats.feedbackMistakes.length > 0 && (
                  <>
                    <h3 className="mt-4 text-sm font-medium">Reported mistakes by check type</h3>
                    <ul className="mt-2 space-y-1 text-sm">
                      {stats.feedbackMistakes.map((m, i) => (
                        <li key={i} className="flex justify-between rounded-md bg-white/5 px-3 py-2"><span>{m.inputType} · {RATING_LABEL[m.rating] ?? m.rating}</span><span className="text-slate-400">{m.count}</span></li>
                      ))}
                    </ul>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {(tab === 'pending' || tab === 'disputed' || tab === 'reviewed') && !loading && (
        <div className="mt-6">
          {items.length === 0 ? (
            <p className="text-slate-400">Nothing here right now.</p>
          ) : (
            <ul className="space-y-3">
              {items.map((r) => (
                <li key={r.id} className="rounded-xl border border-white/10 bg-navy-900/70 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded border px-2 py-0.5 text-xs ${STATUS_LABELS[r.status].style}`}>{STATUS_LABELS[r.status].text}</span>
                    <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs">{CATEGORY_LABELS[r.category]}</span>
                    <span className="text-xs text-slate-400">{TYPE_LABELS[r.indicatorType]} · {r.reportCount} report{r.reportCount === 1 ? '' : 's'}</span>
                  </div>
                  <p className="mt-2 break-all font-mono text-sm text-cyan-200">{r.display}</p>
                  {r.description && <p className="mt-2 text-sm text-slate-300">“{r.description}”</p>}
                  {r.moderationNote && <p className="mt-1 text-xs text-slate-400">Moderator note: {r.moderationNote}</p>}
                  {r.disputes.length > 0 && (
                    <div className="mt-3 rounded-md border border-amber-500/40 bg-amber-500/5 p-3 text-sm">
                      <p className="font-medium text-amber-200">Correction or removal requests ({r.disputes.length})</p>
                      <ul className="mt-1 list-disc pl-5 text-slate-300">
                        {r.disputes.map((d, i) => (<li key={i}>{d.reason}</li>))}
                      </ul>
                    </div>
                  )}
                  <label htmlFor={`note-${r.id}`} className="mt-3 block text-xs text-slate-400">Note (optional, up to 200 characters)</label>
                  <input id={`note-${r.id}`} value={notes[r.id] ?? ''} onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })} maxLength={200} className="mt-1 w-full rounded-md border border-slate-700 bg-navy-950 p-2 text-sm focus:border-cyan-400 focus:outline-none" />
                  <div className="mt-3 flex flex-wrap gap-2">
                    {r.status === 'pending' && (
                      <>
                        <button type="button" onClick={() => act(r.id, 'approve')} className={`${btn} bg-electric hover:bg-blue-500`}>Approve</button>
                        <button type="button" onClick={() => act(r.id, 'reject')} className={`${btn} border border-white/20 hover:border-amber-400`}>Do not publish</button>
                      </>
                    )}
                    {r.status === 'approved' && r.disputes.length > 0 && (
                      <button type="button" onClick={() => act(r.id, 'dismiss_disputes')} className={`${btn} bg-electric hover:bg-blue-500`}>Keep listed (dismiss requests)</button>
                    )}
                    {(r.status === 'pending' || r.status === 'approved') && (
                      <button type="button" onClick={() => act(r.id, 'remove')} className={`${btn} border border-red-400/60 text-red-200 hover:bg-red-500/10`}>Remove</button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {tab === 'audit' && !loading && (
        <div className="mt-6">
          {audit.length === 0 ? (
            <p className="text-slate-400">No administrator actions have been recorded yet.</p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-white/10" tabIndex={0} role="region" aria-label="Audit log (scrolls sideways on small screens)">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/5 text-xs uppercase tracking-wide text-slate-400">
                  <tr><th scope="col" className="px-3 py-2">When</th><th scope="col" className="px-3 py-2">Who</th><th scope="col" className="px-3 py-2">Action</th><th scope="col" className="px-3 py-2">Note</th></tr>
                </thead>
                <tbody>
                  {audit.map((a) => (
                    <tr key={a.id} className="border-t border-white/10">
                      <td className="px-3 py-2 text-slate-400">{new Date(a.createdAt).toLocaleString()}</td>
                      <td className="px-3 py-2">{a.admin}</td>
                      <td className="px-3 py-2">{a.action.replace(/_/g, ' ')}</td>
                      <td className="px-3 py-2 text-slate-400">{a.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
