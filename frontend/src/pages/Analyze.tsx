import { useState } from 'react'
import { analyzeText, type AnalysisResult } from '../services/api'
import AnalysisReport from '../components/AnalysisReport'

export default function Analyze() {
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<AnalysisResult | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      setResult(await analyzeText(text))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section>
      <h1 className="text-3xl font-bold">Analyze a suspicious message</h1>
      <p className="mt-2 text-slate-300">
        Paste an SMS, email, WhatsApp message or job offer. Never paste real passwords, OTPs or card numbers.
      </p>

      <form onSubmit={handleSubmit} className="mt-6">
        <label htmlFor="message" className="block text-sm text-slate-300">Message text</label>
        <textarea
          id="message"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={5000}
          rows={8}
          placeholder="Paste the message here…"
          className="mt-2 w-full rounded-md border border-slate-700 bg-slate-900 p-3 text-slate-100 focus:border-cyan-400 focus:outline-none"
        />
        <div className="mt-1 text-right text-xs text-slate-500">{text.length} / 5000</div>
        <button
          type="submit"
          disabled={loading || text.trim().length === 0}
          className="mt-3 rounded-md bg-blue-600 px-5 py-2.5 font-medium hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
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
