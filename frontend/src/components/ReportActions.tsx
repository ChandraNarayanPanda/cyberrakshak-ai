import { useState } from 'react'
import { Link } from 'react-router-dom'
import { saveFeedback } from '../store/reports'
import type { FeedbackRating } from '../store/storage'
import { errorText } from '../utils/errorText'
import { downloadReportPdf, type ReportData } from '../utils/reportPdf'
import { RISK } from './riskLabels'

const RATINGS: { value: FeedbackRating; label: string }[] = [
  { value: 'helpful', label: '👍 Helpful' },
  { value: 'too_cautious', label: 'Too cautious (it was fine)' },
  { value: 'missed_something', label: 'It missed something' },
  { value: 'unclear', label: 'Hard to understand' },
]

function warningText(result: ReportData): string {
  return [
    `⚠️ I checked something suspicious with CyberRakshak AI. Result: ${RISK[result.risk_label].text}.`,
    ...result.findings.slice(0, 3).map((f) => `• ${f.title}`),
    'Please do not click, pay or share an OTP before you verify it. Cyber crime helpline in India: 1930.',
    window.location.origin,
  ].join('\n')
}

export default function ReportActions({ result }: { result: ReportData }) {
  const [includeDetails, setIncludeDetails] = useState(false)
  const [pdfBusy, setPdfBusy] = useState(false)
  const [pdfError, setPdfError] = useState<string | null>(null)

  const [rating, setRating] = useState<FeedbackRating | null>(null)
  const [note, setNote] = useState('')
  const [copied, setCopied] = useState(false)
  const [sent, setSent] = useState(false)
  const [fbError, setFbError] = useState<string | null>(null)

  const hasDetails = !!(result.claims?.length || result.extracted_text?.trim() || result.decoded?.length)

  async function makePdf() {
    setPdfBusy(true)
    setPdfError(null)
    try {
      await downloadReportPdf(result, includeDetails)
    } catch {
      setPdfError('Could not create the PDF. Please try again.')
    } finally {
      setPdfBusy(false)
    }
  }

  function submitFeedback(e: React.FormEvent) {
    e.preventDefault()
    if (!result.id || !rating) return
    try {
      saveFeedback(result.id, rating, note)
      setSent(true)
    } catch (err) {
      setFbError(errorText(err))
    }
  }

  async function copyWarning() {
    try {
      await navigator.clipboard.writeText(warningText(result))
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  const isWarning = result.risk_label === 'high_concern' || result.risk_label === 'caution'

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="rounded-lg border border-white/10 bg-navy-900/60 p-4">
        <h3 className="text-lg font-semibold">Download this report</h3>
        <p className="mt-1 text-xs text-slate-500">The PDF is made on your device. Download it now for the full report, because My Reports keeps only a short summary.</p>
        {hasDetails && (
          <div className="mt-3 flex gap-2">
            <input id="pdf-details" type="checkbox" checked={includeDetails} onChange={(e) => setIncludeDetails(e.target.checked)} className="mt-1 h-4 w-4 accent-cyan-400" />
            <label htmlFor="pdf-details" className="text-sm text-slate-200">
              Include the details I entered or that were read from my image
              <span className="block text-xs text-slate-500">Off by default. These can contain personal information.</span>
            </label>
          </div>
        )}
        <button type="button" onClick={makePdf} disabled={pdfBusy} className="mt-3 rounded-md bg-electric px-4 py-2 text-sm font-medium hover:bg-blue-500 disabled:opacity-50">
          {pdfBusy ? 'Preparing…' : '⬇ Download PDF'}
        </button>
        {pdfError && <p role="alert" className="mt-2 text-sm text-red-300">{pdfError}</p>}

        {isWarning && (
          <div className="mt-5 border-t border-white/10 pt-4">
            <h3 className="font-semibold">Warn someone</h3>
            <p className="mt-1 text-xs text-slate-500">Shares the result and the warning signs, not what you checked.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <a href={`https://wa.me/?text=${encodeURIComponent(warningText(result))}`} target="_blank" rel="noreferrer" className="rounded-md border border-white/20 px-4 py-2 text-sm hover:border-cyan-glow hover:text-cyan-glow">Share on WhatsApp</a>
              <button type="button" onClick={() => void copyWarning()} className="rounded-md border border-white/20 px-4 py-2 text-sm hover:border-cyan-glow hover:text-cyan-glow">{copied ? 'Copied ✓' : 'Copy warning'}</button>
            </div>
          </div>
        )}
      </div>

      <div className="rounded-lg border border-white/10 bg-navy-900/60 p-4">
        <h3 className="text-lg font-semibold">Was this result useful?</h3>
        {!result.id ? (
          <p className="mt-2 text-sm text-slate-400">Your rating is kept with the saved report, and this result was not saved. You can turn saving on in the <Link to="/privacy-center" className="text-cyan-glow underline">Privacy Center</Link>.</p>
        ) : sent ? (
          <p role="status" className="mt-2 text-sm text-cyan-300">Thank you! Your rating was saved with this report.</p>
        ) : (
          <form onSubmit={submitFeedback} className="mt-2">
            <div role="group" aria-label="Your feedback" className="flex flex-wrap gap-2">
              {RATINGS.map((r) => (
                <button key={r.value} type="button" aria-pressed={rating === r.value} onClick={() => setRating(r.value)} className={`rounded-full border px-3 py-1.5 text-xs transition ${rating === r.value ? 'border-cyan-glow bg-cyan-glow/15 text-cyan-glow' : 'border-white/20 hover:border-cyan-glow/60'}`}>
                  {r.label}
                </button>
              ))}
            </div>
            {rating && (
              <>
                <label htmlFor="fb-note" className="mt-3 block text-sm text-slate-300">Anything to add? (optional)</label>
                <textarea id="fb-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={3} className="mt-1 w-full rounded-md border border-slate-700 bg-navy-950 p-2.5 text-sm focus:border-cyan-400 focus:outline-none" />
                <p className="mt-1 text-xs text-slate-500">Kept with this report. Please don't include passwords, OTPs or card details.</p>
                <button type="submit" className="mt-2 rounded-md bg-electric px-4 py-2 text-sm font-medium hover:bg-blue-500 disabled:opacity-50">
                  Save rating
                </button>
              </>
            )}
            {fbError && <p role="alert" className="mt-2 text-sm text-red-300">{fbError}</p>}
          </form>
        )}
      </div>
    </div>
  )
}
