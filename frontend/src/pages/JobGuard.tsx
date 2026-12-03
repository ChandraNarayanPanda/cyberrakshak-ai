import { useState } from 'react'
import { analyzeJob, type AnalysisResult, type JobExtras } from '../services/api'
import AnalysisReport from '../components/AnalysisReport'

const EXAMPLE = {
  company: 'Infosys',
  title: 'Data Entry Intern',
  email: 'hr.infosys.careers@gmail.com',
  link: 'https://bit.ly/intern-form',
  text: 'Congratulations! You are selected for the Data Entry Intern position. Earn Rs 25000 per week working from home. Pay a registration fee of Rs 999 to confirm your seat. Your interview will be on Telegram. Reply immediately as seats are limited.',
}

const inputClass =
  'mt-1 w-full rounded-md border border-slate-700 bg-navy-950 p-2.5 text-sm focus:border-cyan-400 focus:outline-none'

export default function JobGuard() {
  const [company, setCompany] = useState('')
  const [title, setTitle] = useState('')
  const [email, setEmail] = useState('')
  const [link, setLink] = useState('')
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<(AnalysisResult & JobExtras) | null>(null)

  function loadExample() {
    setCompany(EXAMPLE.company)
    setTitle(EXAMPLE.title)
    setEmail(EXAMPLE.email)
    setLink(EXAMPLE.link)
    setText(EXAMPLE.text)
    setResult(null)
    setError(null)
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      setResult(
        await analyzeJob({
          description: text,
          company_name: company.trim() || undefined,
          job_title: title.trim() || undefined,
          recruiter_email: email.trim() || undefined,
          job_url: link.trim() || undefined,
        }),
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="mx-auto max-w-4xl px-6 py-10">
      <p className="text-sm text-cyan-glow">💼 JobGuard AI</p>
      <h1 className="mt-1 text-3xl font-bold">Is this job or internship <span className="text-gradient">offer genuine?</span></h1>
      <p className="mt-2 text-slate-300">
        Fill in what you know. The more you add, the more we can check. We look at the recruiter email, the link and the wording, then give you a checklist to verify the company yourself.
      </p>

      <form onSubmit={submit} className="glow-card mt-6 rounded-xl border border-white/10 bg-navy-900/70 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="company" className="block text-sm text-slate-300">Company name (optional)</label>
            <input id="company" value={company} onChange={(e) => setCompany(e.target.value)} maxLength={120} className={inputClass} placeholder="e.g. Infosys" />
          </div>
          <div>
            <label htmlFor="title" className="block text-sm text-slate-300">Job title (optional)</label>
            <input id="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} className={inputClass} placeholder="e.g. Data Entry Intern" />
          </div>
          <div>
            <label htmlFor="email" className="block text-sm text-slate-300">Recruiter email (optional)</label>
            <input id="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={254} className={inputClass} placeholder="name@company.com" />
          </div>
          <div>
            <label htmlFor="link" className="block text-sm text-slate-300">Job link (optional)</label>
            <input id="link" value={link} onChange={(e) => setLink(e.target.value)} maxLength={2048} className={inputClass} placeholder="https://…" />
          </div>
        </div>

        <label htmlFor="offer" className="mt-4 block text-sm text-slate-300">Offer or recruiter message (required)</label>
        <textarea id="offer" value={text} onChange={(e) => setText(e.target.value)} maxLength={5000} rows={7} required className={inputClass} placeholder="Paste the job description, offer letter text or recruiter chat here…" />
        <div className="mt-1 text-right text-xs text-slate-500">{text.length} / 5000</div>

        <p className="mt-2 text-xs text-slate-500">
          We never open the link, and we do not look up the company. Please don't paste Aadhaar, PAN, bank or card numbers. We keep only a short result summary (it can include the email domain or link address), deleted automatically (after 30 days by default; logged-in users can choose 7, 30 or 90 days).
        </p>

        <div className="mt-4 flex flex-wrap gap-3">
          <button type="submit" disabled={loading || text.trim().length < 15} className="rounded-md bg-electric px-5 py-2.5 font-medium hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50">
            {loading ? 'Checking…' : 'Check this offer'}
          </button>
          <button type="button" onClick={loadExample} className="rounded-md border border-white/20 px-4 py-2.5 text-sm hover:border-cyan-glow hover:text-cyan-glow">
            Load a fake example
          </button>
        </div>
      </form>

      {error && (
        <div role="alert" className="mt-6 rounded-md border border-red-500 bg-red-500/10 p-4 text-sm text-red-300">
          {error} No result was produced, so please do not assume the offer is genuine.
        </div>
      )}

      {result && <AnalysisReport result={result} />}
    </section>
  )
}
