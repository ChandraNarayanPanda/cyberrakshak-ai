import { useState } from 'react'
import { Link } from 'react-router-dom'
import GuestNote from '../components/GuestNote'
import { RISK, TYPE_NAME } from '../components/riskLabels'
import type { InputType, RiskLabel } from '../engine/types'
import { deleteReport, listReports } from '../store/reports'
import { errorText } from '../utils/errorText'

const selectClass = 'mt-1 block rounded-md border border-slate-700 bg-navy-950 p-2 text-sm focus:border-cyan-400 focus:outline-none'

export default function MyReports() {
  const [reports, setReports] = useState(listReports)
  const [risk, setRisk] = useState<RiskLabel | ''>('')
  const [type, setType] = useState<InputType | ''>('')
  const [error, setError] = useState<string | null>(null)

  function remove(id: string) {
    if (!window.confirm('Delete this report permanently?')) return
    try {
      deleteReport(id)
      setReports(listReports())
    } catch (e) {
      setError(errorText(e))
    }
  }

  const shown = reports.filter((r) => (!risk || r.riskLabel === risk) && (!type || r.inputType === type))

  return (
    <section className="mx-auto max-w-4xl px-6 py-10">
      <h1 className="text-3xl font-bold">My <span className="text-gradient">Reports</span></h1>
      <p className="mt-2 text-sm text-slate-400">
        A short summary of each check, never the full message or image. Reports are deleted automatically after the period you choose in the{' '}
        <Link to="/privacy-center" className="text-cyan-glow underline">Privacy Center</Link>.
      </p>
      <GuestNote />
      {error && <p role="alert" className="mt-4 rounded-md border border-red-500 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}

      {reports.length === 0 ? (
        <div className="mt-6 rounded-xl border border-white/10 bg-navy-900/70 p-6 text-slate-300">
          You have no saved reports yet. <Link to="/analyze" className="text-cyan-glow underline">Analyze something</Link> and it will appear here.
        </div>
      ) : (
        <div className="mt-6 flex flex-wrap items-end gap-3">
          <label className="text-xs text-slate-400">
            Result
            <select value={risk} onChange={(e) => setRisk(e.target.value as RiskLabel | '')} className={selectClass}>
              <option value="">All results</option>
              {Object.entries(RISK).map(([k, v]) => <option key={k} value={k}>{v.text}</option>)}
            </select>
          </label>
          <label className="text-xs text-slate-400">
            Type
            <select value={type} onChange={(e) => setType(e.target.value as InputType | '')} className={selectClass}>
              <option value="">All types</option>
              {Object.entries(TYPE_NAME).map(([k, v]) => <option key={k} value={k}>{v.many}</option>)}
            </select>
          </label>
          <p role="status" className="pb-2 text-sm text-slate-400">{shown.length} of {reports.length}</p>
        </div>
      )}

      <ul className="mt-4 space-y-3">
        {shown.map((r) => (
          <li key={r.id} className="rounded-xl border border-white/10 bg-navy-900/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded border px-2 py-0.5 text-xs ${RISK[r.riskLabel].style}`}>{RISK[r.riskLabel].text}</span>
                <span className="text-xs text-slate-400">{TYPE_NAME[r.inputType].one} · {new Date(r.createdAt).toLocaleString()}</span>
              </div>
              <button type="button" onClick={() => remove(r.id)} className="rounded border border-white/20 px-3 py-1 text-xs hover:border-red-400 hover:text-red-300">Delete</button>
            </div>
            <p className="mt-2 text-sm text-slate-300">{r.summary}</p>
            {r.findings.length > 0 && (
              <details className="mt-2">
                <summary className="cursor-pointer text-sm text-cyan-glow">
                  {r.findings.length} warning sign{r.findings.length === 1 ? '' : 's'}
                </summary>
                <ul className="mt-2 space-y-2">
                  {r.findings.map((f, i) => (
                    <li key={i} className="rounded-lg bg-white/5 p-3 text-sm">
                      <p className="font-medium">{f.title} <span className="text-xs font-normal text-slate-400">· {f.severity}</span></p>
                      <p className="mt-1 break-all font-mono text-xs text-cyan-200">{f.evidence.map((e) => `“${e}”`).join(', ')}</p>
                      <p className="mt-1 text-slate-400">{f.advice}</p>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            <p className="mt-2 text-xs text-slate-500">Deleted automatically on {new Date(r.expiresAt).toLocaleDateString()}</p>
          </li>
        ))}
      </ul>
      {reports.length > 0 && shown.length === 0 && <p className="text-slate-400">No reports match these filters.</p>}
    </section>
  )
}
