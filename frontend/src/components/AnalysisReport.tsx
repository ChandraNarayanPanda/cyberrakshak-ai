import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import type { ReportData } from '../utils/reportPdf'
import ReportActions from './ReportActions'
import { RISK } from './riskLabels'

const SEVERITY_STYLE = {
  high: 'bg-red-500/20 text-red-300',
  medium: 'bg-amber-500/20 text-amber-300',
  low: 'bg-slate-500/20 text-slate-300',
} as const

const CHECK_STYLE = {
  concern: { icon: '⚠️', text: 'Concern', style: 'text-amber-300' },
  no_issue_found: { icon: '✔', text: 'No issue found', style: 'text-cyan-300' },
  not_checked: { icon: '○', text: 'Not checked', style: 'text-slate-400' },
} as const

// Google's own public page. Opened only if the visitor clicks it, and only the website name is included.
const googleStatusUrl = (host: string) => `https://transparencyreport.google.com/safe-browsing/search?url=${encodeURIComponent(host)}`

export default function AnalysisReport({ result }: { result: ReportData }) {
  const label = RISK[result.risk_label]
  const headingRef = useRef<HTMLHeadingElement>(null)

  // Move focus to the result so keyboard and screen-reader users hear it straight away.
  useEffect(() => {
    headingRef.current?.focus()
  }, [result])

  return (
    <section className="mt-8 space-y-6" aria-label="Analysis result">
      <div className={`rounded-lg border p-5 ${label.style}`}>
        <p className="text-xs uppercase tracking-wide opacity-80" id="assessment-label">Overall assessment</p>
        <h2 ref={headingRef} tabIndex={-1} aria-describedby="assessment-label" className="mt-1 scroll-mt-24 text-2xl font-bold focus:outline-none">{label.text}</h2>
        <p className="mt-2 text-sm text-slate-200">{result.summary}</p>
        {result.risk_label === 'no_significant_indicators' && (
          <p className="mt-2 text-sm text-slate-200">
            This does not mean it is safe or genuine. Always verify independently.
          </p>
        )}
        {result.categories.length > 0 && (
          <p className="mt-3 text-xs">Possible categories: {result.categories.join(', ').replaceAll('_', ' ')}</p>
        )}
      </div>

      {result.risk_label === 'high_concern' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-500/40 bg-red-500/5 p-4 text-sm">
          <p><strong>Already paid, or shared an OTP or password?</strong> Act quickly: the first hours matter most.</p>
          <div className="flex flex-wrap gap-2">
            <a href="tel:1930" className="rounded-md bg-red-600 px-4 py-2 font-medium hover:bg-red-700">Call 1930</a>
            <Link to="/emergency" className="rounded-md border border-white/20 px-4 py-2 hover:border-cyan-glow">What to do now</Link>
          </div>
        </div>
      )}

      {result.host && (
        <div className="rounded-lg border border-white/10 bg-navy-900/60 p-4 text-sm">
          <p className="font-medium">Want a second opinion on <span className="break-all font-mono text-cyan-200">{result.host}</span>?</p>
          <p className="mt-1 text-slate-400">Google keeps public lists of unsafe websites. They are not perfect, and new scam sites are often missing.</p>
          <a href={googleStatusUrl(result.host)} target="_blank" rel="noreferrer" className="mt-2 inline-block text-cyan-glow underline">Look it up on Google Safe Browsing ↗</a>
        </div>
      )}

      {result.claims && result.claims.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold">What the offer claims</h3>
          <p className="mt-1 text-xs text-slate-500">These are claims, not verified facts.</p>
          <dl className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
            {result.claims.map((c, i) => (
              <div key={i} className="flex gap-2">
                <dt className="text-slate-400">{c.label}:</dt>
                <dd className="break-all text-slate-200">{c.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {result.checks && result.checks.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold">Checks performed</h3>
          <ul className="mt-2 space-y-2">
            {result.checks.map((c, i) => {
              const s = CHECK_STYLE[c.status]
              return (
                <li key={i} className="rounded-lg border border-white/10 bg-navy-900/60 p-3 text-sm">
                  <p className="font-medium">
                    <span className={`mr-2 ${s.style}`} aria-hidden="true">{s.icon}</span>
                    {c.name} <span className={`ml-1 text-xs ${s.style}`}>· {s.text}</span>
                  </p>
                  <p className="mt-1 text-slate-400">{c.detail}</p>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {result.findings.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold">Warning signs and evidence</h3>
          <div className="mt-3 space-y-3">
            {result.findings.map((f) => (
              <details key={f.rule_id} className="rounded-lg border border-slate-700 bg-slate-900/50 p-4" open={f.severity === 'high'}>
                <summary className="cursor-pointer font-medium">
                  <span className={`mr-2 rounded px-2 py-0.5 text-xs ${SEVERITY_STYLE[f.severity]}`}>{f.severity}</span>
                  {f.title}
                </summary>
                <div className="mt-3 space-y-2 text-sm text-slate-300">
                  <p><span className="text-slate-400">Why it matters:</span> {f.explanation}</p>
                  <div>
                    <p className="text-slate-400">Evidence found:</p>
                    <ul className="mt-1 list-disc pl-5">
                      {f.evidence.map((e, i) => (
                        <li key={i} className="break-all font-mono text-cyan-200">“{e}”</li>
                      ))}
                    </ul>
                  </div>
                  <p className="text-xs text-slate-500">Source: {f.source}</p>
                </div>
              </details>
            ))}
          </div>
        </div>
      )}

      <div>
        <h3 className="text-lg font-semibold">Recommended next steps</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-300">
          {result.next_steps.map((s, i) => (<li key={i}>{s}</li>))}
        </ul>
      </div>

      {result.checklist && result.checklist.length > 0 && (
        <div className="rounded-lg border border-cyan-glow/30 bg-cyan-glow/5 p-4">
          <h3 className="text-lg font-semibold">✅ Verify it yourself (checklist)</h3>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-slate-200">
            {result.checklist.map((s, i) => (<li key={i}>{s}</li>))}
          </ol>
        </div>
      )}

      {result.missing_evidence && result.missing_evidence.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold">Missing verification evidence</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-400">
            {result.missing_evidence.map((s, i) => (<li key={i}>{s}</li>))}
          </ul>
        </div>
      )}

      <div>
        <h3 className="text-lg font-semibold">What could not be verified</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-400">
          {result.not_verified.map((s, i) => (<li key={i}>{s}</li>))}
        </ul>
      </div>

      <ReportActions result={result} />

      <div className="rounded-lg border border-slate-700 p-4 text-xs text-slate-400">
        <p><strong>Limitations:</strong> {result.limitations}</p>
        <p className="mt-2">
          Rules {result.engine_version} · ML model: {result.ml_model} · {new Date(result.analyzed_at).toLocaleString()}
        </p>
        <p className="mt-2">
          Privacy: the full content you submitted is not stored.{' '}
          {result.saved
            ? 'A short summary of this result (including the matched phrases shown above) was saved in this browser and will be deleted automatically.'
            : 'This result was not saved.'}{' '}
          <Link to="/privacy" className="underline hover:text-cyan-glow">Privacy Policy</Link>
        </p>
      </div>
    </section>
  )
}

