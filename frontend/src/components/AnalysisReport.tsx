import type { AnalysisResult, JobExtras, Reputation, UrlExtras } from '../services/api'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import ReportActions from './ReportActions'

const LABELS = {
  flagged_unsafe: { text: 'Flagged by Google Safe Browsing', style: 'border-red-600 bg-red-600/15 text-red-200' },
  high_concern: { text: 'High concern', style: 'border-red-500 bg-red-500/10 text-red-300' },
  caution: { text: 'Caution', style: 'border-amber-500 bg-amber-500/10 text-amber-300' },
  no_significant_indicators: { text: 'No significant indicators found', style: 'border-cyan-500 bg-cyan-500/10 text-cyan-300' },
  unable_to_determine: { text: 'Unable to determine', style: 'border-slate-500 bg-slate-500/10 text-slate-300' },
} as const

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

const LEARN_MORE: Record<string, { label: string; href: string }> = {
  SOCIAL_ENGINEERING: { label: 'About phishing and deceptive sites', href: 'https://developers.google.com/search/docs/monitor-debug/security/social-engineering' },
  MALWARE: { label: 'About malware', href: 'https://developers.google.com/search/docs/monitor-debug/security/malware' },
  UNWANTED_SOFTWARE: { label: 'Unwanted software policy', href: 'https://www.google.com/about/company/unwanted-software-policy.html' },
}

const REPUTATION_STATUS: Record<Reputation['status'], string> = {
  match: 'Listed',
  no_match: 'Not listed',
  not_requested: 'Not requested',
  not_configured: 'Not checked',
  unavailable: 'Not checked',
  rate_limited: 'Not checked',
  skipped: 'Not checked',
}

function ReputationPanel({ rep }: { rep: Reputation }) {
  const when = rep.checked_at ? new Date(rep.checked_at).toLocaleString() : null
  return (
    <div>
      <h3 className="text-lg font-semibold">Reputation check</h3>
      <div className="mt-2 rounded-lg border border-white/10 bg-navy-900/60 p-3 text-sm">
        <p className="font-medium">
          {rep.provider} <span className={`ml-1 text-xs ${rep.status === 'match' ? 'text-red-300' : 'text-slate-400'}`}>· {REPUTATION_STATUS[rep.status]}</span>
        </p>
        <p className="mt-1 text-slate-400">{rep.detail}</p>
        {when && <p className="mt-1 text-xs text-slate-500">Checked: {when}. Reputation can change quickly, so check again later if it matters.</p>}
        {rep.status === 'match' && (
          <div className="mt-3 space-y-1 text-xs text-slate-400">
            <p>
              Advisory provided by Google.{' '}
              <a className="text-cyan-glow underline" href="https://developers.google.com/safe-browsing/v4/advisory" target="_blank" rel="noreferrer">Safe Browsing Advisory</a>
            </p>
            {rep.threat_types.filter((t) => LEARN_MORE[t]).map((t) => (
              <p key={t}><a className="text-cyan-glow underline" href={LEARN_MORE[t].href} target="_blank" rel="noreferrer">{LEARN_MORE[t].label}</a></p>
            ))}
          </div>
        )}
        <p className="mt-3 text-xs text-slate-500">
          Google's protection is not perfect: some unsafe sites are not listed, and some safe sites may be listed by mistake.
        </p>
      </div>
    </div>
  )
}

export default function AnalysisReport({ result }: { result: AnalysisResult & Partial<JobExtras> & Partial<UrlExtras> }) {
  const label = LABELS[result.risk_label]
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

      {result.reputation && result.reputation.status !== 'not_requested' && <ReputationPanel rep={result.reputation} />}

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
            ? 'A short summary of this result (including the matched phrases shown above) was saved and will be deleted automatically.'
            : 'This result was not saved.'}{' '}
          <Link to="/privacy" className="underline hover:text-cyan-glow">Privacy Policy</Link>
        </p>
      </div>
    </section>
  )
}

