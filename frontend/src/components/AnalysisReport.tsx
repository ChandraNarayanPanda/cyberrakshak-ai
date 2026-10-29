import type { AnalysisResult } from '../services/api'

const LABELS = {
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

export default function AnalysisReport({ result }: { result: AnalysisResult }) {
  const label = LABELS[result.risk_label]

  return (
    <div className="mt-8 space-y-6">
      <div className={`rounded-lg border p-5 ${label.style}`}>
        <p className="text-xs uppercase tracking-wide opacity-80">Overall assessment</p>
        <h2 className="mt-1 text-2xl font-bold">{label.text}</h2>
        <p className="mt-2 text-sm text-slate-200">{result.summary}</p>
        {result.risk_label === 'no_significant_indicators' && (
          <p className="mt-2 text-sm text-slate-200">
            This does not mean the message is safe. Always verify independently.
          </p>
        )}
        {result.categories.length > 0 && (
          <p className="mt-3 text-xs">Possible categories: {result.categories.join(', ').replaceAll('_', ' ')}</p>
        )}
      </div>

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
                    <p className="text-slate-400">Evidence found in the message:</p>
                    <ul className="mt-1 list-disc pl-5">
                      {f.evidence.map((e, i) => (
                        <li key={i} className="font-mono text-cyan-200">“{e}”</li>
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

      <div>
        <h3 className="text-lg font-semibold">What could not be verified</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-400">
          {result.not_verified.map((s, i) => (<li key={i}>{s}</li>))}
        </ul>
      </div>

      <div className="rounded-lg border border-slate-700 p-4 text-xs text-slate-400">
        <p><strong>Limitations:</strong> {result.limitations}</p>
        <p className="mt-2">
          Rules {result.engine_version} · ML model: {result.ml_model} · {new Date(result.analyzed_at).toLocaleString()}
        </p>
        <p className="mt-2">
          Privacy: your original message is not stored. Only the result summary is kept, and it is deleted automatically after 30 days.
        </p>
      </div>
    </div>
  )
}
