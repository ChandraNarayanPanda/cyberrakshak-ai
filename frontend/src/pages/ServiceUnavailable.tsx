import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useServiceStatus } from '../context/ServiceStatusContext'

const STATE_TEXT = {
  checking: 'Checking the service now…',
  ok: 'The service is answering again. You can run checks now.',
  degraded: 'Our server is online, but the checking service is not answering.',
  down: 'Our server cannot be reached from your device.',
} as const

export default function ServiceUnavailable() {
  const { state, lastChecked, recheck } = useServiceStatus()
  const [busy, setBusy] = useState(false)

  async function retry() {
    setBusy(true)
    await recheck()
    setBusy(false)
  }

  return (
    <section className="mx-auto max-w-3xl px-6 py-14" aria-labelledby="unavail-title">
      <p className="text-sm text-cyan-glow">Service status</p>
      <h1 id="unavail-title" className="mt-1 text-3xl font-bold">Checks are not available <span className="text-gradient">right now</span></h1>

      <div role="status" className={`mt-6 rounded-xl border p-5 ${state === 'ok' ? 'border-cyan-500/50 bg-cyan-500/10' : 'border-amber-500/40 bg-amber-500/10'}`}>
        <p className="font-medium">{STATE_TEXT[state]}</p>
        {lastChecked && <p className="mt-1 text-sm text-slate-300">Last checked: {lastChecked.toLocaleTimeString()}</p>}
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" onClick={() => void retry()} disabled={busy} className="rounded-md bg-electric px-4 py-2 text-sm font-medium hover:bg-blue-500 disabled:opacity-60">
            {busy ? 'Checking…' : 'Check again'}
          </button>
          {state === 'ok' && <Link to="/analyze" className="rounded-md border border-white/20 px-4 py-2 text-sm hover:border-cyan-glow">Go to Analyze</Link>}
        </div>
      </div>

      <div className="mt-8 space-y-6 text-slate-300">
        <div>
          <h2 className="text-xl font-semibold text-white">What this means</h2>
          <p className="mt-2">
            When the service is down, <strong className="text-white">no check can run and no result is produced</strong>.
            A missing result is not a "safe" result. Until a check works, treat any suspicious message, link, QR code or job offer with care.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-white">What you can do now</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            <li>Do not click the link, scan the QR code, pay, or share an OTP, PIN or password.</li>
            <li>Contact the company or bank yourself, using a phone number or website you find independently (not the one in the message).</li>
            <li>Wait a few minutes and use <strong className="text-white">Check again</strong>. Free servers can take up to a minute to wake up.</li>
            <li>Check your own internet connection.</li>
          </ul>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-white">These still work without the server</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            <li><Link to="/emergency" className="text-cyan-glow underline">Emergency Response Center</Link>: checklists if you think you were scammed.</li>
            <li><Link to="/awareness" className="text-cyan-glow underline">Cyber Awareness guides</Link> and the <Link to="/awareness/quiz" className="text-cyan-glow underline">safety quiz</Link>.</li>
            <li>The Rakshak chat guide (bottom-right button). It runs in your browser.</li>
          </ul>
        </div>

        <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-5">
          <h2 className="text-lg font-semibold text-white">Lost money or shared bank details?</h2>
          <p className="mt-1">
            Do not wait for this website. Call your bank, then call <a href="tel:1930" className="font-semibold text-cyan-glow underline">1930</a> and report at{' '}
            <a href="https://cybercrime.gov.in/" target="_blank" rel="noreferrer" className="text-cyan-glow underline">cybercrime.gov.in</a>.
          </p>
        </div>
      </div>
    </section>
  )
}
