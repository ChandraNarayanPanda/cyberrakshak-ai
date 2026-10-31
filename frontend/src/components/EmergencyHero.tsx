export default function EmergencyHero() {
  return (
    <header className="relative mx-auto max-w-5xl px-6 pb-6 pt-14">
      <div className="grid items-center gap-8 md:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-red-400/40 bg-red-500/10 px-3 py-1 text-xs tracking-wide text-red-200">
            <span className="relative flex h-2 w-2">
              <span className="pulse-dot absolute inline-flex h-full w-full rounded-full bg-red-400" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" />
            </span>
            Emergency Response · India
          </p>
          <h1 className="mt-5 text-4xl font-extrabold leading-tight sm:text-5xl">
            Scammed? <span className="text-gradient">Take a breath.</span><br />
            We'll fix this together.
          </h1>
          <p className="mt-4 max-w-xl text-lg text-slate-300">
            It can happen to anyone, and it is never your fault. Follow the steps for your situation, and act fast if money is involved.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="tel:1930" className="rounded-lg bg-red-600 px-6 py-3 font-semibold shadow-lg shadow-red-600/30 transition hover:bg-red-500">
              📞 Call 1930 now
            </a>
            <a href="#steps" className="rounded-lg border border-white/25 px-6 py-3 transition hover:border-cyan-glow hover:text-cyan-glow">
              Choose my situation ↓
            </a>
          </div>
        </div>

        <div className="relative mx-auto flex h-72 w-72 items-center justify-center" aria-hidden="true">
          <span className="ring-pulse absolute inset-0 rounded-full border border-red-400/50" />
          <span className="ring-pulse ring-delay absolute inset-0 rounded-full border border-red-400/40" />
          <span className="absolute inset-6 rounded-full bg-red-600/15 blur-2xl" />
          <svg viewBox="0 0 120 140" className="absolute h-60 w-60 opacity-90" fill="none">
            <defs>
              <linearGradient id="sos" x1="10" y1="0" x2="110" y2="140" gradientUnits="userSpaceOnUse">
                <stop stopColor="#fb7185" />
                <stop offset="1" stopColor="#2f7bff" />
              </linearGradient>
            </defs>
            <path d="M60 6 12 24v38c0 33 20 54 48 68 28-14 48-35 48-68V24L60 6Z" stroke="url(#sos)" strokeWidth="3" strokeLinejoin="round" fill="rgba(7,15,31,0.55)" />
          </svg>
          <img src="/images/help-phone.webp" width={408} height={216} alt="" className="float-soft relative w-52 drop-shadow-[0_10px_30px_rgba(239,68,68,0.45)]" />
        </div>
      </div>
    </header>
  )
}
