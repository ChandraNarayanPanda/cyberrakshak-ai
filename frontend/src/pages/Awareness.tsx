import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CATEGORIES, GUIDES, type Category, type Guide } from '../awareness/content'

export function GuideCover({ guide, className = 'h-36' }: { guide: Guide; className?: string }) {
  if (guide.image) {
    return <img src={guide.image} alt="" loading="lazy" className={`w-full object-cover ${className}`} />
  }
  return (
    <div className={`relative flex w-full items-center justify-center overflow-hidden bg-gradient-to-br ${guide.accent} ${className}`} aria-hidden="true">
      <div className="cyber-grid absolute inset-0 opacity-60" />
      <span className="relative text-6xl drop-shadow-lg">{guide.emoji}</span>
    </div>
  )
}

export default function Awareness() {
  const [category, setCategory] = useState<Category | 'All'>('All')
  const [query, setQuery] = useState('')

  const q = query.trim().toLowerCase()
  const shown = GUIDES.filter(
    (g) =>
      (category === 'All' || g.category === category) &&
      (!q || g.title.toLowerCase().includes(q) || g.tagline.toLowerCase().includes(q) || g.intro.toLowerCase().includes(q)),
  )

  const chip = (active: boolean) =>
    `rounded-full border px-3 py-1.5 text-sm transition ${active ? 'border-cyan-glow bg-cyan-glow/15 text-cyan-glow' : 'border-white/15 text-slate-300 hover:border-cyan-glow/50'}`

  return (
    <section className="mx-auto max-w-6xl px-6 py-10">
      <div className="grid items-center gap-8 md:grid-cols-[1.3fr_1fr]">
        <div>
          <p className="text-sm text-cyan-glow">📚 Cyber Awareness Hub</p>
          <h1 className="mt-1 text-4xl font-extrabold leading-tight">Know the trick. <span className="text-gradient">Beat the scam.</span></h1>
          <p className="mt-3 text-slate-300">
            Short, practical guides to the scams that reach people in India, with red flags to spot and what to do. No jargon and no blame.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to="/awareness/quiz" className="rounded-lg bg-electric px-5 py-2.5 font-semibold hover:bg-blue-500">Take the safety quiz</Link>
            <Link to="/emergency" className="rounded-lg border border-white/20 px-5 py-2.5 hover:border-cyan-glow hover:text-cyan-glow">I think I was scammed</Link>
          </div>
        </div>
        <img src="/images/ai-robot.webp" width={1279} height={720} alt="A robot touching a glowing shield and keyhole symbol" className="glow-card rounded-2xl border border-white/10" />
      </div>

      <div className="mt-10 flex flex-wrap items-center gap-2" role="group" aria-label="Filter guides by type">
        <button type="button" onClick={() => setCategory('All')} aria-pressed={category === 'All'} className={chip(category === 'All')}>All</button>
        {CATEGORIES.map((c) => (
          <button key={c} type="button" onClick={() => setCategory(c)} aria-pressed={category === c} className={chip(category === c)}>{c}</button>
        ))}
      </div>

      <div className="mt-4">
        <label htmlFor="guide-search" className="sr-only">Search guides</label>
        <input
          id="guide-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search guides, for example OTP, job, QR…"
          className="w-full max-w-md rounded-md border border-slate-700 bg-navy-950 p-2.5 text-sm focus:border-cyan-400 focus:outline-none"
        />
      </div>

      {shown.length === 0 ? (
        <p className="mt-8 text-slate-400">No guides match that search. Try a different word, or choose All.</p>
      ) : (
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((g) => (
            <li key={g.slug}>
              <Link to={`/awareness/${g.slug}`} className="group block h-full overflow-hidden rounded-2xl border border-white/10 bg-navy-900/70 transition hover:-translate-y-1 hover:border-cyan-glow/40">
                <GuideCover guide={g} />
                <div className="p-5">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="rounded-full bg-white/10 px-2 py-0.5">{g.category}</span>
                    <span>{g.minutes} min read</span>
                    {g.sensitive && <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-rose-300">Sensitive</span>}
                  </div>
                  <h2 className="mt-2 text-lg font-semibold group-hover:text-cyan-glow">{g.title}</h2>
                  <p className="mt-1 text-sm text-slate-400">{g.tagline}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-12 rounded-2xl border border-white/10 bg-navy-900/60 p-6 text-sm text-slate-300">
        <h2 className="font-semibold text-white">Official places to learn and report</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li><a className="text-cyan-glow underline" href="https://cybercrime.gov.in/" target="_blank" rel="noreferrer">cybercrime.gov.in</a>: the national cyber crime reporting portal (helpline: 1930).</li>
          <li><a className="text-cyan-glow underline" href="https://www.cert-in.org.in/" target="_blank" rel="noreferrer">CERT-In</a>: India's national cyber security agency, with advisories.</li>
        </ul>
        <p className="mt-3 text-xs text-slate-500">These guides give general safety information, not legal or financial advice. Scams change over time, so always verify through an official source you find yourself.</p>
      </div>
    </section>
  )
}
