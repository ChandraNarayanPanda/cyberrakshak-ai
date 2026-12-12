import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import AnalysisReport from '../components/AnalysisReport'
import { analyzeText, analyzeUrl, type AnalysisResult } from '../services/api'

type Mode = 'text' | 'url'

// Made-up examples. The links use ".example", which can never be a real website.
const EXAMPLES: Record<Mode, { label: string; value: string }[]> = {
  text: [
    { label: 'Fake KYC alert', value: 'Dear customer, your bank KYC has expired. Your account will be blocked today. Update KYC now at http://kyc-verify-update.example/login and share the OTP sent to your phone.' },
    { label: '"Digital arrest" call', value: 'This is officer Verma from CBI. Your Aadhaar is linked to money laundering. You are under digital arrest. Transfer your savings to the RBI safe account and do not tell anyone.' },
    { label: '"Hi Mom, new number"', value: 'Hi mom, this is my new number, my phone fell in water. I urgently need Rs 15,000 for a fee. Please send it now, I will explain later.' },
    { label: 'Normal bank notice', value: 'Your account statement for November is ready. Never share your OTP, PIN or password with anyone, including bank staff.' },
  ],
  url: [
    { label: 'Lookalike bank', value: 'https://sbi-bank-kyc-update.example/login/verify' },
    { label: 'Hidden by @', value: 'https://www.paypal.com@secure-pay.example/login' },
    { label: 'Short link', value: 'https://bit.ly/claim-your-gift' },
    { label: 'Official website', value: 'https://www.onlinesbi.sbi/' },
  ],
}

export default function Analyze() {
  const [params] = useSearchParams()
  const prefill = params.get('link') ?? ''

  const [mode, setMode] = useState<Mode>(prefill || params.get('mode') === 'link' ? 'url' : 'text')
  const [text, setText] = useState('')
  const [link, setLink] = useState(prefill.slice(0, 2048))
  const [result, setResult] = useState<AnalysisResult | null>(null)

  function switchMode(next: Mode) {
    setMode(next)
    setResult(null)
  }

  function run(value: string) {
    setResult(mode === 'text' ? analyzeText(value) : analyzeUrl(value))
  }

  function tryExample(value: string) {
    if (mode === 'text') setText(value)
    else setLink(value)
    run(value)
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

      <form onSubmit={(e) => { e.preventDefault(); run(mode === 'text' ? text : link) }} className="glow-card mt-6 rounded-xl border border-white/10 bg-navy-900/70 p-5">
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
              We never open the link. We only inspect the text of the address.
            </p>
            <p className="mt-2 text-sm text-slate-300">
              Checking a <strong className="text-white">phone number, UPI ID or email</strong> instead? Use{' '}
              <Link to="/community" className="text-cyan-glow underline">Scam Watch</Link>.
            </p>
          </>
        )}
        <button
          type="submit"
          disabled={empty}
          className="mt-3 rounded-md bg-electric px-5 py-2.5 font-medium hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Analyze
        </button>

        <div className="mt-5 border-t border-white/10 pt-4">
          <p className="text-sm text-slate-300">Nothing to check? Try a made-up example:</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {EXAMPLES[mode].map((ex) => (
              <button key={ex.label} type="button" onClick={() => tryExample(ex.value)} className="rounded-full border border-white/20 px-3 py-1.5 text-xs hover:border-cyan-glow hover:text-cyan-glow">
                {ex.label}
              </button>
            ))}
          </div>
        </div>
      </form>

      {result && <AnalysisReport result={result} />}
    </section>
  )
}
