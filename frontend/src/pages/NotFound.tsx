import { Link, useLocation } from 'react-router-dom'

const SUGGESTIONS = [
  { to: '/analyze', label: 'Check a message or link' },
  { to: '/jobguard', label: 'Check a job offer' },
  { to: '/qr', label: 'Check a QR code' },
  { to: '/awareness', label: 'Learn about scams' },
]

export default function NotFound() {
  const { pathname } = useLocation()

  return (
    <section className="relative overflow-hidden" aria-labelledby="nf-title">
      <div className="cyber-grid pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative mx-auto max-w-2xl px-6 py-20 text-center">
        <p className="text-gradient text-7xl font-extrabold sm:text-8xl" aria-hidden="true">404</p>
        <h1 id="nf-title" className="mt-4 text-3xl font-bold">Page not found</h1>
        <p className="mt-3 text-slate-300">
          We could not find <code className="break-all rounded bg-white/10 px-1.5 py-0.5 text-sm">{pathname.slice(0, 80)}</code>.
          The link may be old or mistyped.
        </p>
        <p className="mt-3 text-sm text-slate-400">
          Did a message send you here? Scammers sometimes use links that look like ours. Only trust links you typed yourself.
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/" className="rounded-md bg-electric px-5 py-2.5 font-medium hover:bg-blue-500">Go to home page</Link>
          <Link to="/emergency" className="rounded-md border border-white/20 px-5 py-2.5 hover:border-cyan-glow">I think I was scammed</Link>
        </div>

        <nav aria-label="Popular pages" className="mt-10">
          <h2 className="text-sm uppercase tracking-wide text-slate-400">Or try one of these</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {SUGGESTIONS.map((s) => (
              <li key={s.to}>
                <Link to={s.to} className="block rounded-lg border border-white/10 bg-navy-900/70 px-4 py-3 text-sm hover:border-cyan-glow/50">
                  {s.label} →
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </section>
  )
}
