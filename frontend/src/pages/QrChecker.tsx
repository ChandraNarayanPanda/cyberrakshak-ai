import { useEffect, useRef, useState } from 'react'
import FilePreview from '../components/FilePreview'
import AnalysisReport from '../components/AnalysisReport'
import QrCamera from '../components/QrCamera'
import { Link } from 'react-router-dom'
import QrScanArt from '../components/QrScanArt'
import type { QrExtras } from '../engine/types'
import { analyzeQrContents, analyzeQrImage, type AnalysisResult } from '../services/api'
import { errorText } from '../utils/errorText'

const MAX_BYTES = 5 * 1024 * 1024
const OK_TYPES = ['image/png', 'image/jpeg', 'image/webp']

const KIND_NAME: Record<string, string> = {
  upi: 'UPI payment request',
  url: 'Website link',
  text: 'Plain text',
  command: 'Command (not a normal link)',
  action: 'Phone action (call, SMS or email)',
  crypto: 'Cryptocurrency payment request',
  wifi: 'Wi-Fi network',
}

const SAMPLES = [
  { label: 'Fake bank-style link', file: 'sample-fake-link.png', receive: false, note: 'A made-up lookalike of a payment brand' },
  { label: 'Fake "refund" QR', file: 'sample-upi-payment.png', receive: true, note: 'A payment QR sold as a way to receive money' },
  { label: 'Normal shop payment QR', file: 'sample-upi-payment.png', receive: false, note: 'The same QR with no "receive" story' },
  { label: 'Genuine sign-in link', file: 'sample-genuine-link.png', receive: false, note: 'A real brand address' },
]

export default function QrChecker() {
  const [file, setFile] = useState<File | null>(null)
  const [receive, setReceive] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [camera, setCamera] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<(AnalysisResult & QrExtras) | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  function onScan(contents: string) {
    setCamera(false)
    setError(null)
    setFile(null)
    setResult(analyzeQrContents([contents], receive))
  }

  function accept(f: File | null) {
    setCamera(false)
    setResult(null)
    setError(null)
    if (!f) {
      setFile(null)
      return
    }
    if (!OK_TYPES.includes(f.type)) {
      setFile(null)
      setError('Please choose a PNG, JPEG or WEBP image.')
      return
    }
    if (f.size > MAX_BYTES) {
      setFile(null)
      setError('That image is larger than 5 MB. Please use a smaller photo or screenshot.')
      return
    }
    setFile(f)
  }

  // Paste a screenshot with Ctrl + V
  useEffect(() => {
    function onPaste(e: ClipboardEvent) {
      const item = Array.from(e.clipboardData?.items ?? []).find((i) => i.type.startsWith('image/'))
      const pasted = item?.getAsFile()
      if (pasted) accept(pasted)
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  })

  async function loadSample(s: (typeof SAMPLES)[number]) {
    try {
      const res = await fetch(`/samples/${s.file}`)
      if (!res.ok) throw new Error('missing')
      const blob = await res.blob()
      accept(new File([blob], s.file, { type: 'image/png' }))
      setReceive(s.receive)
    } catch {
      setError('Could not load the sample image.')
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!file) return
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      setResult(await analyzeQrImage(file, receive))
    } catch (err) {
      setError(errorText(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="mx-auto max-w-4xl px-6 py-10">
      <div className="grid items-center gap-8 md:grid-cols-[1.1fr_1fr]">
        <div>
          <p className="text-sm text-cyan-glow">📱 QR Safety Checker</p>
          <h1 className="mt-1 text-3xl font-bold">Where does this QR code <span className="text-gradient">really lead?</span></h1>
          <p className="mt-2 text-slate-300">
            Point your camera at a QR code, or upload a photo or screenshot. See what is inside before you pay or open anything.
          </p>
        </div>
        <QrScanArt className="mx-auto h-auto w-full max-w-md" />
      </div>

      <form onSubmit={submit} className="glow-card mt-6 rounded-xl border border-white/10 bg-navy-900/70 p-5">
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); accept(e.dataTransfer.files?.[0] ?? null) }}
          className={`rounded-xl border-2 border-dashed p-6 text-center transition focus-within:border-cyan-glow ${
            dragging ? 'border-cyan-glow bg-cyan-glow/10' : 'border-white/20'
          }`}
        >
          <input
            ref={inputRef}
            id="qr-file"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={(e) => {
              accept(e.target.files?.[0] ?? null)
              e.target.value = ''
            }}
          />
          <label htmlFor="qr-file" className="inline-block cursor-pointer rounded-md bg-electric px-5 py-2.5 font-medium hover:bg-blue-500">
            Choose an image
          </label>
          <button type="button" onClick={() => setCamera(true)} className="ml-3 rounded-md border border-white/20 px-5 py-2.5 font-medium hover:border-cyan-glow hover:text-cyan-glow">
            📷 Use camera
          </button>
          <p className="mt-3 text-sm text-slate-300">or drag and drop it here, or paste a screenshot with <kbd className="rounded bg-white/10 px-1.5">Ctrl</kbd> + <kbd className="rounded bg-white/10 px-1.5">V</kbd></p>
          <p className="mt-1 text-xs text-slate-500">PNG, JPEG or WEBP, up to 5 MB</p>
          {file && <p className="mt-3 text-sm text-cyan-glow">Selected: {file.name}</p>}
        </div>

        {camera && <QrCamera onScan={onScan} onClose={() => setCamera(false)} />}

        {file && (
          <FilePreview file={file} alt="Preview of the image you selected" className="mx-auto mt-4 max-h-60 rounded-lg border border-white/10 object-contain" />
        )}

        <div className="mt-5">
          <p className="text-sm text-slate-300">No QR code handy? Try a sample:</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {SAMPLES.map((s) => (
              <button key={s.label} type="button" onClick={() => loadSample(s)} title={s.note} className="rounded-full border border-white/20 px-3 py-1.5 text-xs hover:border-cyan-glow hover:text-cyan-glow">
                {s.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-500">Samples are made-up QR codes that lead nowhere real. The result is worked out from the image, just like for your own files.</p>
        </div>

        <div className="mt-5 flex gap-3">
          <input id="receive" type="checkbox" checked={receive} onChange={(e) => setReceive(e.target.checked)} className="mt-1 h-4 w-4 accent-cyan-400" />
          <label htmlFor="receive" className="text-sm text-slate-200">
            Someone told me to scan this to <strong>receive</strong> money, a refund, a prize or a job payment
            <span className="block text-xs text-slate-500">Tick this if it applies. It helps us catch the most common QR scam.</span>
          </label>
        </div>

        <p className="mt-3 text-xs text-slate-500">
          Your image and camera stay on your device. Nothing is uploaded, and we never open links or contact your bank.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="submit" disabled={!file || loading} className="rounded-md bg-electric px-5 py-2.5 font-medium hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50">
            {loading ? 'Reading the QR code…' : 'Check this QR code'}
          </button>
          {!file && <span className="text-xs text-slate-500">Choose or drop an image first.</span>}
        </div>
      </form>

      {error && (
        <div role="alert" className="mt-6 rounded-md border border-red-500 bg-red-500/10 p-4 text-sm text-red-300">
          {error} No result was produced, so please do not assume the QR code is safe.
        </div>
      )}

      {result && (
        <>
          <div className="mt-8">
            <h2 className="text-lg font-semibold">What the QR code contains</h2>
            {result.decoded.length === 0 ? (
              <p className="mt-2 text-sm text-slate-400">No QR code could be read in this image.</p>
            ) : (
              <div className="mt-3 space-y-3">
                {result.decoded.map((d, i) => (
                  <div key={i} className="rounded-xl border border-white/10 bg-navy-900/70 p-4 text-sm">
                    <p className="text-xs uppercase tracking-wide text-cyan-glow">{KIND_NAME[d.kind] ?? d.kind}</p>
                    <p className="mt-2 break-all rounded-md bg-navy-950 p-3 font-mono text-xs text-slate-200">{d.raw}</p>
                    {Object.keys(d.details).length > 0 && (
                      <dl className="mt-3 grid gap-x-6 gap-y-1 sm:grid-cols-2">
                        {Object.entries(d.details).map(([k, v]) => (
                          <div key={k} className="flex gap-2">
                            <dt className="text-slate-400">{k}:</dt>
                            <dd className="break-all text-slate-200">{v}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                    <p className="mt-3 text-xs text-slate-500">Shown as text only. Nothing was opened or paid.</p>
                    {d.kind === 'url' && (
                      <Link to={`/analyze?link=${encodeURIComponent(d.raw)}`} className="mt-3 inline-block text-sm text-cyan-glow underline">Check this link in LinkShield →</Link>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
          <AnalysisReport result={result} />
        </>
      )}
    </section>
  )
}


