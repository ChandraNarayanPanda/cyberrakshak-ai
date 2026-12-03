import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { analyzeText, analyzeUrl, type AnalysisResult, type UrlExtras } from '../services/api'
import AnalysisReport from '../components/AnalysisReport'

type Mode = 'text' | 'url'

export default function Analyze() {
  const [params] = useSearchParams()
  const prefill = params.get('link') ?? ''

  const [mode, setMode] = useState<Mode>(prefill || params.get('mode') === 'link' ? 'url' : 'text')
  const [text, setText] = useState('')
  const [link, setLink] = useState(prefill.slice(0, 2048))
  const [checkRep, setCheckRep] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<(AnalysisResult & Partial<UrlExtras>) | null>(null)

  function switchMode(next: Mode) {
    setMode(next)
    setError(null)
    setResult(null)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      setResult(mode === 'text' ? await analyzeText(text) : await analyzeUrl(link, checkRep))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  const tabClass = (active: boolean) =>
    `rounded-md px-4 py-2 text-sm font-medium ${
      active ? 'bg-electric text-white' : 'border border-slate-700 text-slate-300 hover:text-white'
    }`

  const empty = mode === 'text' ? text.trim().length === 0 : link.trim().length === 0

  return (
    <section className="mx-auto max-w-4xl px-6 py-10">
      <h1 className="text-3xl font-bold">Analyze <span className="text-gradient">suspicious content</span></h1>
      <p className="mt-2 text-slate-300">
        Never paste real passwords, OTPs or card numbers. Got a QR code? <Link to="/qr" className="text-cyan-glow underline">Use the QR Safety Checker</Link>.
      </p>

      <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="What do you want to check?">
        <button type="button" aria-pressed={mode === 'text'} className={tabClass(mode === 'text')} onClick={() => switchMode('text')}>
          Message
        </button>
        <button type="button" aria-pressed={mode === 'url'} className={tabClass(mode === 'url')} onClick={() => switchMode('url')}>
          Link (LinkShield)
        </button>
      </div>

      <form onSubmit={handleSubmit} className="glow-card mt-6 rounded-xl border border-white/10 bg-navy-900/70 p-5">
        {mode === 'text' ? (
          <>
            <label htmlFor="message" className="block text-sm text-slate-300">Message text (SMS, email, WhatsApp, job offer)</label>
            <textarea
              id="message"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={5000}
              rows={8}
              placeholder="Paste the message here…"
              className="mt-2 w-full rounded-md border border-slate-700 bg-navy-950 p-3 text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
            <div className="mt-1 text-right text-xs text-slate-500">{text.length} / 5000</div>
          </>
        ) : (
          <>
            <label htmlFor="link" className="block text-sm text-slate-300">Suspicious link</label>
            <input
              id="link"
              type="text"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              maxLength={2048}
              placeholder="https://example.com/page"
              className="mt-2 w-full rounded-md border border-slate-700 bg-navy-950 p-3 text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
            <p className="mt-2 text-xs text-slate-500">
              We never open the link. By default we only inspect the text of the address, on our own server.
            </p>
            <p className="mt-2 text-sm text-slate-300">
              Checking a <strong className="text-white">phone number, UPI ID or email</strong> instead? Use the{' '}
              <Link to="/community" className="text-cyan-glow underline">Community Watch lookup</Link> to see whether others reported it.
            </p>

            <div className="mt-4 flex gap-3 rounded-lg border border-white/10 bg-navy-950/60 p-3">
              <input id="rep" type="checkbox" checked={checkRep} onChange={(e) => setCheckRep(e.target.checked)} className="mt-1 h-4 w-4 accent-cyan-400" />
              <label htmlFor="rep" className="text-sm text-slate-200">
                Also check this link with <strong>Google Safe Browsing</strong> (optional)
                <span className="mt-1 block text-xs text-slate-500">
                  If you tick this, the link address is sent to Google. Nothing else is sent. Google's lists are not perfect: they can miss unsafe sites and can list safe ones by mistake. Used for non-commercial purposes under Google's terms.
                </span>
              </label>
            </div>
          </>
        )}
        <button
          type="submit"
          disabled={loading || empty}
          className="mt-3 rounded-md bg-electric px-5 py-2.5 font-medium hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? 'Analyzing…' : 'Analyze'}
        </button>
      </form>

      {error && (
        <div role="alert" className="mt-6 rounded-md border border-red-500 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      {result && <AnalysisReport result={result} />}
    </section>
  )
}
