import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = { children: ReactNode; fullPage?: boolean }
type State = { failed: boolean }

// Catches a crash in one page so the rest of the site keeps working.
// It shows no technical details and never shows a result.
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Only in development, and only in this browser's console. Nothing is sent anywhere.
    if (import.meta.env.DEV) console.error('Page crashed:', error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children

    return (
      <section className={`mx-auto max-w-2xl px-6 ${this.props.fullPage ? 'py-24' : 'py-16'}`} aria-labelledby="crash-title">
        <div className="glow-card rounded-2xl border border-white/10 bg-navy-900/80 p-8 text-center">
          <p className="text-4xl" aria-hidden="true">🛠️</p>
          <h1 id="crash-title" className="mt-3 text-2xl font-bold">This page stopped working</h1>
          <p className="mt-3 text-slate-300">
            Something went wrong while showing this page. If you were checking a message or link,{' '}
            <strong className="text-white">no result was produced</strong>, so please do not assume it is safe.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-md bg-electric px-5 py-2.5 font-medium hover:bg-blue-500"
            >
              Reload the page
            </button>
            {/* Plain links (not router links): the router itself may be what failed. */}
            <a href="/" className="rounded-md border border-white/20 px-5 py-2.5 hover:border-cyan-glow">Go to home page</a>
          </div>
          <p className="mt-6 text-sm text-slate-400">
            Lost money to a scam? Call <a href="tel:1930" className="text-cyan-glow underline">1930</a> or visit{' '}
            <a href="https://cybercrime.gov.in/" target="_blank" rel="noreferrer" className="text-cyan-glow underline">cybercrime.gov.in</a>.
          </p>
        </div>
      </section>
    )
  }
}
