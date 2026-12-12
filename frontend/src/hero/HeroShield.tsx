import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import '@fontsource/orbitron/700.css'
import ShieldFallback from './ShieldFallback'

type Mode = 'loading' | 'live' | 'fallback'

function hasWebGL2(): boolean {
  try {
    const c = document.createElement('canvas')
    return !!c.getContext('webgl2')
  } catch {
    return false
  }
}

const MOBILE_QUERY = '(max-width: 767px), (pointer: coarse)'
const REDUCED_QUERY = '(prefers-reduced-motion: reduce)'

export default function HeroShield() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  // Checked once: WebGL support does not change while the page is open.
  const [webgl] = useState(hasWebGL2)
  const [mode, setMode] = useState<Mode>(() => (webgl ? 'loading' : 'fallback'))
  const [reduced, setReduced] = useState(() => window.matchMedia(REDUCED_QUERY).matches)

  useEffect(() => {
    const m = window.matchMedia(REDUCED_QUERY)
    const onChange = () => setReduced(m.matches)
    m.addEventListener('change', onChange)
    return () => m.removeEventListener('change', onChange)
  }, [])

  // Load the 3D scene only after the text has rendered and the browser is idle.
  useEffect(() => {
    let cancelled = false
    let handle: { dispose: () => void } | null = null

    if (!webgl) return

    const begin = async () => {
      try {
        const { startShieldScene } = await import('./shieldScene')
        if (cancelled || !canvasRef.current) return
        handle = startShieldScene(canvasRef.current, {
          reducedMotion: reduced,
          mobile: window.matchMedia(MOBILE_QUERY).matches,
          onReady: () => !cancelled && setMode('live'),
          onError: () => !cancelled && setMode('fallback'),
        })
      } catch {
        if (!cancelled) setMode('fallback')
      }
    }

    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(() => void begin(), { timeout: 1200 })
      : window.setTimeout(() => void begin(), 300)

    return () => {
      cancelled = true
      if (window.cancelIdleCallback && typeof idle === 'number') window.cancelIdleCallback(idle)
      window.clearTimeout(idle as number)
      handle?.dispose()
    }
  }, [reduced, webgl])

  return (
    <section
      className="relative isolate flex min-h-[max(600px,calc(100svh-4.5rem))] flex-col overflow-hidden bg-[#050A18]"
      aria-labelledby="hero-title"
      data-hero-mode={mode}
    >
      {/* visual layer (decorative) */}
      <div className="absolute inset-0 -z-10" aria-hidden="true">
        <div
          className={`absolute inset-x-0 top-[6%] mx-auto aspect-square w-[min(62vw,420px)] transition-opacity duration-700 sm:top-[8%] ${
            mode === 'live' ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <ShieldFallback />
        </div>
        {mode !== 'fallback' && (
          <canvas
            ref={canvasRef}
            className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${mode === 'live' ? 'opacity-100' : 'opacity-0'}`}
          />
        )}
        <div className="absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-[#050A18] via-[#050A18]/85 to-transparent" />
      </div>

      {/* text layer */}
      <div className="relative mt-auto px-6 pb-14 pt-[min(68vw,440px)] text-center sm:pb-16">
        <h1
          id="hero-title"
          className="font-orbitron text-[clamp(1.45rem,7.4vw,3.75rem)] font-bold uppercase tracking-[0.06em] text-white sm:tracking-[0.12em] [text-shadow:0_0_18px_rgba(0,229,255,0.65),0_0_42px_rgba(0,229,255,0.35)]"
        >
          CyberRakshak
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-slate-200 sm:text-xl">Your Shield Against Spam &amp; Fraud</p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            to="/analyze"
            className="rounded-lg bg-[#00E5FF] px-6 py-3 font-semibold text-[#050A18] shadow-lg shadow-cyan-500/30 transition hover:bg-[#5ff0ff]"
          >
            Check a message or link
          </Link>
          <a
            href="#features"
            className="rounded-lg border border-[#00E5FF]/70 px-6 py-3 font-semibold text-[#00E5FF] transition hover:bg-[#00E5FF]/10"
          >
            Learn More
          </a>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm">
          <span className="inline-flex items-center gap-2 text-cyan-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
            Free · no sign-up · checks run on your device
          </span>
          <Link to="/emergency" className="text-slate-300 underline underline-offset-4 hover:text-white">
            I think I was scammed
          </Link>
        </div>
      </div>
    </section>
  )
}
