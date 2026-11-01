import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { GUIDES } from '../awareness/content'
import { GuideCover } from './Awareness'

export default function GuidePage() {
  const { slug } = useParams()
  const guide = GUIDES.find((g) => g.slug === slug)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [slug])

  if (!guide) {
    return (
      <section className="mx-auto max-w-3xl px-6 py-14">
        <h1 className="text-3xl font-bold">Guide not found</h1>
        <p className="mt-2 text-slate-300">We could not find that guide.</p>
        <Link to="/awareness" className="mt-4 inline-block text-cyan-glow underline">Back to all guides</Link>
      </section>
    )
  }

  const more = GUIDES.filter((g) => g.slug !== guide.slug).slice(0, 3)

  return (
    <article className="mx-auto max-w-3xl px-6 py-10">
      <Link to="/awareness" className="text-sm text-cyan-glow hover:underline">← All guides</Link>

      <div className="mt-4 overflow-hidden rounded-2xl border border-white/10">
        <GuideCover guide={guide} className="h-48 sm:h-56" />
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
        <span className="rounded-full bg-white/10 px-2 py-0.5">{guide.category}</span>
        <span>{guide.minutes} min read</span>
        {guide.sensitive && <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-rose-300">Sensitive topic</span>}
      </div>
      <h1 className="mt-2 text-3xl font-extrabold">{guide.title}</h1>
      <p className="mt-1 text-lg text-cyan-glow">{guide.tagline}</p>
      <p className="mt-4 text-slate-300">{guide.intro}</p>

      {guide.sensitive && (
        <div className="mt-5 rounded-xl border border-rose-400/40 bg-rose-500/10 p-4 text-sm text-rose-100">
          If this is happening to you right now, you are not alone, and you are not to blame. In immediate danger, call <strong>112</strong>. You can also call Tele-MANAS on <strong>14416</strong> to talk to someone.
        </div>
      )}

      <h2 className="mt-8 text-xl font-semibold">How it works</h2>
      <ol className="mt-3 space-y-2">
        {guide.howItWorks.map((s, i) => (
          <li key={i} className="flex gap-3 text-slate-300">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-electric/30 text-xs font-semibold">{i + 1}</span>
            <span>{s}</span>
          </li>
        ))}
      </ol>

      <div className="mt-8 rounded-2xl border border-red-400/30 bg-red-500/5 p-5">
        <h2 className="text-lg font-semibold text-red-200">🚩 Red flags</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-200">
          {guide.redFlags.map((s, i) => (<li key={i}>{s}</li>))}
        </ul>
      </div>

      <div className="mt-5 rounded-2xl border border-cyan-glow/30 bg-cyan-glow/5 p-5">
        <h2 className="text-lg font-semibold text-cyan-glow">✅ What to do</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-200">
          {guide.whatToDo.map((s, i) => (<li key={i}>{s}</li>))}
        </ul>
      </div>

      <div className="mt-5 rounded-2xl border border-white/10 bg-navy-900/70 p-5">
        <h2 className="text-lg font-semibold">If it already happened</h2>
        <p className="mt-2 text-sm text-slate-300">{guide.ifHappened}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link to="/emergency" className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium hover:bg-red-500">Emergency help</Link>
          {guide.tool && guide.tool.to !== '/emergency' && (
            <Link to={guide.tool.to} className="rounded-md border border-white/20 px-4 py-2 text-sm hover:border-cyan-glow hover:text-cyan-glow">{guide.tool.label}</Link>
          )}
          <Link to={`/awareness/quiz?guide=${guide.slug}`} className="rounded-md border border-white/20 px-4 py-2 text-sm hover:border-cyan-glow hover:text-cyan-glow">Quick quiz on this topic</Link>
        </div>
      </div>

      <h2 className="mt-10 text-lg font-semibold">More guides</h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-3">
        {more.map((g) => (
          <li key={g.slug}>
            <Link to={`/awareness/${g.slug}`} className="block h-full rounded-xl border border-white/10 bg-navy-900/70 p-4 text-sm transition hover:border-cyan-glow/40">
              <span aria-hidden="true">{g.emoji}</span> <span className="font-medium">{g.title}</span>
            </Link>
          </li>
        ))}
      </ul>

      <p className="mt-8 text-xs text-slate-500">General safety information, not legal or financial advice. Verify through official sources you find yourself.</p>
    </article>
  )
}
