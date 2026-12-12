import { useState } from 'react'
import type { ScreenshotExtras } from '../engine/types'
import { analyzeScreenshot, type AnalysisResult } from '../services/api'
import { errorText } from '../utils/errorText'
import AnalysisReport from '../components/AnalysisReport'
import ImageDropzone from '../components/ImageDropzone'

const SAMPLES = [
  { label: 'Fake job offer chat', file: 'sample-fake-offer-chat.png', note: 'A made-up recruiter chat asking for a fee' },
  { label: 'Fake bank SMS', file: 'sample-kyc-sms.png', note: 'A made-up KYC and OTP message' },
  { label: 'Normal chat', file: 'sample-normal-chat.png', note: 'An ordinary friendly message' },
]

function confidenceLabel(c: number) {
  if (c >= 0.9) return 'High'
  if (c >= 0.7) return 'Medium'
  return 'Low'
}

export default function ScreenshotChecker() {
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<(AnalysisResult & ScreenshotExtras) | null>(null)

  function chooseFile(f: File | null) {
    setFile(f)
    setResult(null)
  }

  async function loadSample(s: (typeof SAMPLES)[number]) {
    setError(null)
    try {
      const res = await fetch(`/samples/${s.file}`)
      if (!res.ok) throw new Error('missing')
      chooseFile(new File([await res.blob()], s.file, { type: 'image/png' }))
    } catch {
      setError('Could not load the sample image.')
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!file) return
    setLoading(true)
    setProgress(0)
    setError(null)
    setResult(null)
    try {
      setResult(await analyzeScreenshot(file, setProgress))
    } catch (err) {
      setError(errorText(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="mx-auto max-w-4xl px-6 py-10">
      <p className="text-sm text-cyan-glow">🖼️ Screenshot Analyzer</p>
      <h1 className="mt-1 text-3xl font-bold">Got a suspicious chat or SMS <span className="text-gradient">as a screenshot?</span></h1>
      <p className="mt-2 text-slate-300">
        Upload it and we read the text in the image, hide sensitive numbers, and check it for scam warning signs. You see exactly what we read, so you can correct us.
      </p>

      <form onSubmit={submit} className="glow-card mt-6 rounded-xl border border-white/10 bg-navy-900/70 p-5">
        <ImageDropzone id="shot-file" file={file} onFile={chooseFile} onError={setError} />

        <div className="mt-5">
          <p className="text-sm text-slate-300">No screenshot handy? Try a sample:</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {SAMPLES.map((s) => (
              <button key={s.label} type="button" onClick={() => loadSample(s)} title={s.note} className="rounded-full border border-white/20 px-3 py-1.5 text-xs hover:border-cyan-glow hover:text-cyan-glow">
                {s.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-500">Samples are made-up pictures. The result is worked out from the image, just like for your own screenshots.</p>
        </div>

        <p className="mt-4 text-xs text-slate-500">
          Your image is read on your device. It is never uploaded or stored. Card, Aadhaar and PAN numbers, one-time codes and most of each phone number are hidden before the check. English text only.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="submit" disabled={!file || loading} className="rounded-md bg-electric px-5 py-2.5 font-medium hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50">
            {loading ? 'Reading the image…' : 'Read and check'}
          </button>
          {!file && <span className="text-xs text-slate-500">Choose, drop or paste an image first.</span>}
          {loading && (
            <span role="status" className="text-xs text-slate-400">
              {progress ? `Reading the text: ${progress}%` : 'Getting the text reader ready. The first time takes a little longer.'}
            </span>
          )}
        </div>
      </form>

      {error && (
        <div role="alert" className="mt-6 rounded-md border border-red-500 bg-red-500/10 p-4 text-sm text-red-300">
          {error} No result was produced, so please do not assume the message is safe.
        </div>
      )}

      {result && (
        <>
          <div className="mt-8">
            <h2 className="text-lg font-semibold">Text we read from your image</h2>
            <p className="mt-1 text-xs text-slate-500">
              {result.ocr.lines} line{result.ocr.lines === 1 ? '' : 's'} · reading confidence: {confidenceLabel(result.ocr.confidence)} ({Math.round(result.ocr.confidence * 100)}%). Compare it with your image, because OCR can misread words.
            </p>
            {result.extracted_text.trim() ? (
              <pre className="mt-2 whitespace-pre-wrap break-words rounded-xl border border-white/10 bg-navy-950 p-4 font-mono text-xs text-slate-200">{result.extracted_text}</pre>
            ) : (
              <p className="mt-2 text-sm text-slate-400">No text could be read in this image.</p>
            )}
          </div>
          <AnalysisReport result={result} />
        </>
      )}
    </section>
  )
}
