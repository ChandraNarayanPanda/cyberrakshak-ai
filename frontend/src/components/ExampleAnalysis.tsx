import { useState } from 'react'
import { Link } from 'react-router-dom'
import { analyzeText } from '../engine/text'
import { RISK } from './riskLabels'

// Made-up messages, run through the real engine when the page opens.
const EXAMPLES = [
  {
    id: 'kyc_scam',
    title: 'A made-up "KYC expired" SMS',
    input:
      'Dear customer, your bank KYC has expired. Your account will be blocked today. Update KYC now at http://kyc-verify-update.example/login and share the OTP sent to your phone.',
  },
  {
    id: 'bank_notice',
    title: 'A made-up normal bank notice',
    input:
      'Your account statement for November is ready. Never share your OTP, PIN or password with anyone, including bank staff. For help, use the phone number printed on your card.',
  },
].map((e) => ({ ...e, output: analyzeText(e.input) }))

type Example = (typeof EXAMPLES)[number]

const SEVERITY: Record<string, string> = {
  high: 'bg-red-500/20 text-red-300',
  medium: 'bg-amber-500/20 text-amber-300',
  low: 'bg-slate-500/20 text-slate-300',
}

function ExampleResult({ ex }: { ex: Example }) {
  const label = RISK[ex.output.risk_label]
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div>
        <p className="text-xs uppercase tracking-wide text-slate-400">Input (synthetic sample, not a real message)</p>
        <blockquote className="mt-2 break-words rounded-lg border border-white/10 bg-navy-950/80 p-4 font-mono text-sm leading-relaxed text-slate-200">
          {ex.input}
        </blockquote>
        <p className="mt-2 text-xs text-slate-400">
          The link uses <code>.example</code>, a domain reserved for examples, so it cannot be a real website.
        </p>
      </div>

      <div>
        <p className="text-xs uppercase tracking-wide text-slate-400">Real output from the engine</p>
        <div className={`mt-2 rounded-lg border p-4 ${label.style}`}>
          <p className="text-lg font-bold">{label.text}</p>
          <p className="mt-1 text-sm text-slate-200">{ex.output.summary}</p>
        </div>

        {ex.output.findings.length > 0 ? (
          <ul className="mt-3 space-y-2">
            {ex.output.findings.map((f) => (
              <li key={f.rule_id} className="rounded-lg border border-white/10 bg-navy-900/70 p-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-xs ${SEVERITY[f.severity]}`}>{f.severity}</span>
                  <span className="font-medium text-white">{f.title}</span>
                </div>
                <p className="mt-1.5 text-slate-300">
                  Evidence:{' '}
                  {f.evidence.map((e, i) => (
                    <span key={i}>
                      {i > 0 && ', '}
                      <q className="break-all rounded bg-white/10 px-1 text-cyan-100">{e}</q>
                    </span>
                  ))}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 rounded-lg border border-white/10 bg-navy-900/70 p-3 text-sm text-slate-300">
            No warnings matched. This is <strong className="text-white">not</strong> a "safe" verdict: the rules simply found nothing.
          </p>
        )}

        <p className="mt-3 text-xs text-slate-400">
          Engine {ex.output.engine_version} · machine-learning model: {ex.output.ml_model}
        </p>
      </div>
    </div>
  )
}

export default function ExampleAnalysis() {
  const [active, setActive] = useState(EXAMPLES[0].id)
  const ex = EXAMPLES.find((e) => e.id === active) ?? EXAMPLES[0]

  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6" aria-labelledby="example-title">
      <h2 id="example-title" className="text-3xl font-bold">Example analysis</h2>
      <p className="mt-2 max-w-3xl text-slate-400">
        Two made-up messages and what our rule-based engine really returned for them. Nothing here is a real customer, statistic or case.
      </p>

      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Choose an example">
        {EXAMPLES.map((e) => (
          <button
            key={e.id}
            type="button"
            aria-pressed={e.id === active}
            onClick={() => setActive(e.id)}
            className={`rounded-md px-4 py-2 text-sm font-medium ${e.id === active ? 'bg-electric text-white' : 'border border-slate-700 text-slate-300 hover:text-white'}`}
          >
            {e.title}
          </button>
        ))}
      </div>

      <div className="glow-card mt-5 rounded-2xl border border-white/10 bg-navy-900/60 p-4 sm:p-6" aria-live="polite">
        <ExampleResult ex={ex} />
      </div>

      <p className="mt-4 text-sm text-slate-400">
        Results on made-up examples do not show real-world accuracy. The rules can miss scams and can warn about honest messages.{' '}
        <Link to="/analyze" className="text-cyan-glow underline">Try your own message →</Link>
      </p>
    </section>
  )
}
