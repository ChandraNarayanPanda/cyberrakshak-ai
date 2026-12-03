import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { deleteReport, getMyReports, type ReportSummary } from '../services/api'

const LABELS = {
  flagged_unsafe: { text: 'Flagged by Google (when checked)', style: 'border-red-600 bg-red-600/15 text-red-200' },
  high_concern: { text: 'High concern', style: 'border-red-500 bg-red-500/10 text-red-300' },
  caution: { text: 'Caution', style: 'border-amber-500 bg-amber-500/10 text-amber-300' },
  no_significant_indicators: { text: 'No significant indicators', style: 'border-cyan-500 bg-cyan-500/10 text-cyan-300' },
  unable_to_determine: { text: 'Unable to determine', style: 'border-slate-500 bg-slate-500/10 text-slate-300' },
} as const

export default function MyReports() {
  const { user, loading: authLoading } = useAuth()
  const [reports, setReports] = useState<ReportSummary[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!user) return
    getMyReports()
      .then((r) => setReports(r.reports))
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load reports.'))
  }, [user])

  async function remove(id: string) {
    if (!window.confirm('Delete this report permanently?')) return
    try {
      await deleteReport(id)
      setReports((list) => (list ?? []).filter((r) => r.id !== id))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not delete the report.')
    }
  }

  if (authLoading) return <section className="mx-auto max-w-4xl px-6 py-10 text-slate-400">Loading…</section>

  if (!user) {
    return (
      <section className="mx-auto max-w-4xl px-6 py-14">
        <h1 className="text-3xl font-bold">My Reports</h1>
        <p className="mt-3 text-slate-300">Log in to see your saved analyses.</p>
        <div className="mt-5 flex gap-3">
          <Link to="/login" className="rounded-md bg-electric px-5 py-2.5 font-medium hover:bg-blue-500">Log in</Link>
          <Link to="/register" className="rounded-md border border-white/20 px-5 py-2.5 hover:border-cyan-glow">Create account</Link>
        </div>
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-4xl px-6 py-10">
      <h1 className="text-3xl font-bold">My <span className="text-gradient">Reports</span></h1>
      <p className="mt-2 text-sm text-slate-400">
        Only you can see these. We keep a short result summary (with the matched phrases or link parts), not the full original text, and reports are deleted automatically after the period you chose in the Privacy Center.
      </p>

      {error && <p role="alert" className="mt-4 rounded-md border border-red-500 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}

      {reports === null && !error && <p className="mt-6 text-slate-400">Loading your reports…</p>}

      {reports && reports.length === 0 && (
        <div className="mt-6 rounded-xl border border-white/10 bg-navy-900/70 p-6 text-slate-300">
          You have no saved reports yet. <Link to="/analyze" className="text-cyan-glow underline">Analyze something</Link> while logged in and it will appear here.
        </div>
      )}

      <ul className="mt-6 space-y-3">
        {reports?.map((r) => {
          const label = LABELS[r.riskLabel]
          return (
            <li key={r.id} className="rounded-xl border border-white/10 bg-navy-900/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className={`rounded border px-2 py-0.5 text-xs ${label.style}`}>{label.text}</span>
                  <span className="text-xs text-slate-400">{r.inputType === 'url' ? 'Link' : r.inputType === 'job' ? 'Job offer' : r.inputType === 'qr' ? 'QR code' : r.inputType === 'screenshot' ? 'Screenshot' : 'Message'} · {new Date(r.createdAt).toLocaleString()}</span>
                </div>
                <button type="button" onClick={() => remove(r.id)} className="rounded border border-white/20 px-3 py-1 text-xs hover:border-red-400 hover:text-red-300">Delete</button>
              </div>
              {r.categories.length > 0 && (
                <p className="mt-2 text-xs text-slate-400">Categories: {r.categories.join(', ').replaceAll('_', ' ')}</p>
              )}
              {r.findings.length > 0 && (
                <ul className="mt-2 list-disc pl-5 text-sm text-slate-300">
                  {r.findings.slice(0, 4).map((f, i) => (<li key={i}>{f.title}</li>))}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}




