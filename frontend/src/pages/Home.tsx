import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import BackendStatus from '../components/BackendStatus'
import ExampleAnalysis from '../components/ExampleAnalysis'
import Faq from '../components/Faq'

const FEATURES = [
  { icon: '🔍', name: 'Scam Detection', text: 'Paste a suspicious SMS, email or WhatsApp message and see the exact words that raise concern.', live: true },
  { icon: '🔗', name: 'LinkShield', text: 'Inspect a link for lookalike brands, shorteners and IP addresses. We never open it.', live: true },
  { icon: '💼', name: 'JobGuard AI', text: 'Check job and internship offers for fee requests and recruiter red flags.', live: true },
  { icon: '🖼️', name: 'Screenshot Analyzer', text: 'Extract and analyze text from screenshots of chats and offers.', live: true },
  { icon: '📱', name: 'QR Safety Checker', text: 'Decode a QR code and examine where it leads before you scan or pay.', live: true },
  { icon: '🚨', name: 'Emergency Response', text: 'Step-by-step help if you think you were scammed, with India helpline 1930.', live: true },
  { icon: '🧠', name: 'Explainable results', text: 'Every warning shows its evidence and what could not be verified.', live: true },
  { icon: '📚', name: 'Cyber Awareness Hub', text: 'Learn how modern scams work so you can spot them early.', live: true },
]

function JobVideo() {
  const ref = useRef<HTMLVideoElement>(null)
  const [reduced, setReduced] = useState(false)

  useEffect(() => {
    const m = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduced(m.matches)
    const v = ref.current
    if (!v || m.matches) return
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) v.play().catch(() => {})
      else v.pause()
    }, { threshold: 0.4 })
    io.observe(v)
    return () => io.disconnect()
  }, [])

  return (
    <video
      ref={ref}
      className="aspect-video w-full rounded-xl object-cover"
      src="/video/job-offer-demo.mp4"
      muted
      loop
      playsInline
      preload="metadata"
      poster="/images/job-offer-poster.webp"
      controls={reduced}
      aria-label="Animation: a fake job offer on a phone is attacked by warnings, then neutralized by a protective shield"
    />
  )
}

export default function Home() {
  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="cyber-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="pointer-events-none absolute left-1/2 top-0 h-80 w-[40rem] -translate-x-1/2 rounded-full bg-electric/20 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto max-w-6xl px-6 pb-16 pt-20 text-center">
          <p className="inline-block rounded-full border border-cyan-glow/30 bg-cyan-glow/10 px-3 py-1 text-xs tracking-wide text-cyan-glow">
            Evidence-based scam checks · Built for India's Gen Z
          </p>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-extrabold leading-tight sm:text-6xl">
            Think before you click.<br />
            <span className="text-gradient">Your guardian in the digital world.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-300">
            Check suspicious messages and links, and see the evidence behind every warning instead of a mystery score.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/analyze" className="rounded-lg bg-electric px-6 py-3 font-semibold shadow-lg shadow-electric/30 transition hover:bg-blue-500">
              Analyze Suspicious Content
            </Link>
            <Link to="/emergency" className="rounded-lg border border-white/20 px-6 py-3 transition hover:border-cyan-glow hover:text-cyan-glow">
              I think I was scammed
            </Link>
          </div>
          <div className="mt-6"><BackendStatus /></div>

          <div className="glow-card mx-auto mt-12 overflow-hidden rounded-2xl border border-white/10">
            <img
              src="/images/hero.webp"
              width={1920}
              height={982}
              alt="A young person checks a message on their phone while a glowing digital shield protects them from red warning alerts"
              className="h-auto w-full"
              fetchPriority="high"
            />
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="mx-auto max-w-6xl px-6 py-16" aria-labelledby="features">
        <h2 id="features" className="text-3xl font-bold">What CyberRakshak AI does</h2>
        <p className="mt-2 text-slate-400">Features marked "Live" work today. The rest are on the roadmap.</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <article key={f.name} className="rounded-xl border border-white/10 bg-navy-900/70 p-5 transition hover:-translate-y-1 hover:border-cyan-glow/40">
              <div className="flex items-center justify-between">
                <span className="text-2xl" aria-hidden="true">{f.icon}</span>
                <span className={`rounded-full px-2 py-0.5 text-xs ${f.live ? 'bg-cyan-glow/15 text-cyan-glow' : 'bg-white/10 text-slate-400'}`}>
                  {f.live ? 'Live' : 'Coming soon'}
                </span>
              </div>
              <h3 className="mt-3 font-semibold">{f.name}</h3>
              <p className="mt-1 text-sm text-slate-400">{f.text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* JOBGUARD VIDEO */}
      <section className="border-y border-white/10 bg-navy-900/50 py-16" aria-labelledby="jobguard">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 lg:grid-cols-2">
          <div>
            <p className="text-sm text-cyan-glow">JobGuard AI · live now</p>
            <h2 id="jobguard" className="mt-2 text-3xl font-bold">Fake job offers cost students real money.</h2>
            <p className="mt-3 text-slate-300">
              Scammers ask for "registration fees" and ID documents before any real hiring happens. JobGuard AI looks for these signs and gives you a checklist to verify the company yourself.
            </p>
            <p className="mt-3 text-sm text-slate-500">The animation is an illustration, not a real detection result.</p>
            <Link to="/jobguard" className="mt-5 inline-block text-cyan-glow underline underline-offset-4">Check a job offer →</Link>
          </div>
          <div className="glow-card overflow-hidden rounded-2xl border border-white/10 p-1.5">
            <JobVideo />
          </div>
        </div>
      </section>

      <ExampleAnalysis />

      {/* WHO WE PROTECT */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-6 py-16 lg:grid-cols-2" aria-labelledby="who">
        <img src="/images/protect.webp" width={1600} height={819} loading="lazy" alt="Two young people using phones under a large protective shield dome over a city" className="glow-card rounded-2xl border border-white/10" />
        <div>
          <h2 id="who" className="text-3xl font-bold">Made for students, job seekers and online shoppers</h2>
          <p className="mt-3 text-slate-300">
            Fake internships, UPI refund tricks, KYC alerts and investment lures reach young people every day. CyberRakshak AI explains what looks wrong in plain language so you can decide calmly.
          </p>
        </div>
      </section>

      {/* EXPLAINABLE */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-6 pb-16 lg:grid-cols-2" aria-labelledby="explain">
        <div className="lg:order-1">
          <h2 id="explain" className="text-3xl font-bold">Evidence, not just a score</h2>
          <ul className="mt-4 space-y-3 text-slate-300">
            <li>✔ Every warning shows the exact words or link parts that triggered it.</li>
            <li>✔ We list what could <em>not</em> be verified.</li>
            <li>✔ "No indicators found" is never called "safe".</li>
            <li>✔ If our service is down, you get an error, never a fake result.</li>
          </ul>
        </div>
        <img src="/images/ai-robot.webp" width={1279} height={720} loading="lazy" alt="A robot touching a glowing shield and keyhole symbol" className="glow-card rounded-2xl border border-white/10" />
      </section>

      {/* PRIVACY */}
      <section className="mx-auto max-w-6xl px-6 pb-20" aria-labelledby="privacy">
        <div className="rounded-2xl border border-white/10 bg-navy-900/70 p-8">
          <h2 id="privacy" className="text-2xl font-bold">Our privacy commitments</h2>
          <div className="mt-4 grid gap-4 text-sm text-slate-300 sm:grid-cols-3">
            <p><strong className="text-white">We don't keep the full message.</strong> Only a short result summary with a few matched phrases is saved, and you can turn saving off.</p>
            <p><strong className="text-white">Results auto-delete.</strong> After 7, 30 or 90 days (your choice when logged in; 30 days for guests).</p>
            <p><strong className="text-white">We never open your links.</strong> We inspect the address text only. Google Safe Browsing is used only if you tick the box.</p>
          </div>
          <p className="mt-5 text-sm text-slate-400">
            Read the <Link to="/privacy" className="text-cyan-glow underline">Privacy Policy</Link> for the full details.
          </p>
        </div>
      </section>

      <Faq />
    </>
  )
}
