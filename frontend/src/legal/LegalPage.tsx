import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export const LEGAL_LAST_UPDATED = '12 December 2026'

export function ContactLink() {
  return (
    <a href="https://github.com/ChandraNarayanPanda/cyberrakshak-ai/issues" target="_blank" rel="noreferrer" className="text-cyan-glow underline">
      the project's GitHub page
    </a>
  )
}

export type LegalSection = { id: string; title: string; body: ReactNode }

export default function LegalPage({ title, intro, sections }: { title: string; intro: ReactNode; sections: LegalSection[] }) {
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14" aria-labelledby="legal-title">
      <h1 id="legal-title" className="text-3xl font-bold sm:text-4xl">{title}</h1>
      <p className="mt-2 text-sm text-slate-400">Last updated: {LEGAL_LAST_UPDATED}</p>
      <div className="mt-4 space-y-3 text-slate-300">{intro}</div>

      <nav aria-label="On this page" className="mt-8 rounded-xl border border-white/10 bg-navy-900/70 p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">On this page</h2>
        <ol className="mt-3 grid list-decimal gap-1.5 pl-5 text-sm sm:grid-cols-2">
          {sections.map((s) => (
            <li key={s.id}><a href={`#${s.id}`} className="text-cyan-glow hover:underline">{s.title}</a></li>
          ))}
        </ol>
      </nav>

      <div className="mt-10 space-y-10">
        {sections.map((s, i) => (
          <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="scroll-mt-24">
            <h2 id={`${s.id}-h`} className="text-xl font-semibold text-white sm:text-2xl">{i + 1}. {s.title}</h2>
            <div className="legal-body mt-3 space-y-3 text-slate-300">{s.body}</div>
          </section>
        ))}
      </div>

      <p className="mt-12 border-t border-white/10 pt-6 text-sm text-slate-400">
        See also: <Link to="/privacy" className="text-cyan-glow underline">Privacy Policy</Link> ·{' '}
        <Link to="/terms" className="text-cyan-glow underline">Terms of Use</Link> ·{' '}
        <Link to="/privacy-center" className="text-cyan-glow underline">Privacy Center</Link>
      </p>
    </article>
  )
}
