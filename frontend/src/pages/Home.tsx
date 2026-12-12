import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import HeroShield from '../hero/HeroShield'
import ExampleAnalysis from '../components/ExampleAnalysis'
import Faq from '../components/Faq'

const FEATURES = [
  { icon: '🔍', name: 'Scam Detection', text: 'Paste a suspicious SMS, email or WhatsApp message and see the exact words that raise concern.', to: '/analyze' },
  { icon: '🔗', name: 'LinkShield', text: 'Inspect a link for lookalike brands, shorteners and IP addresses. We never open it.', to: '/analyze?mode=link' },
  { icon: '💼', name: 'JobGuard AI', text: 'Check job and internship offers for fee requests and recruiter red flags.', to: '/jobguard' },
  { icon: '🖼️', name: 'Screenshot Analyzer', text: 'Extract and analyze text from screenshots of chats and offers.', to: '/screenshot' },
  { icon: '📱', name: 'QR Safety Checker', text: 'Scan a QR code with your camera or a photo, and see where it leads before you pay.', to: '/qr' },
  { icon: '🛰️', name: 'Scam Watch', text: 'Check a phone number, UPI ID or email, keep a watchlist, and get a ready-made complaint.', to: '/community' },
  { icon: '🚨', name: 'Emergency Response', text: 'Step-by-step help if you think you were scammed, with India helpline 1930.', to: '/emergency' },
  { icon: '📚', name: 'Cyber Awareness Hub', text: 'Learn how modern scams work, then test yourself with the safety quiz.', to: '/awareness' },
]

function JobVideo() {
  const ref = useRef<HTMLVideoElement>(null)
  const [reduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    const v = ref.current
    if (!v || reduced) return
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) v.play().catch(() => {})
      else v.pause()
    }, { threshold: 0.4 })
    io.observe(v)
    return () => io.disconnect()
  }, [reduced])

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
      <HeroShield />

      {/* FEATURES */}
      <section className="mx-auto max-w-6xl scroll-mt-20 px-6 py-16" aria-labelledby="features">
        <h2 id="features" className="text-3xl font-bold">What CyberRakshak AI does</h2>
        <p className="mt-2 text-slate-400">Eight tools, all free. Pick one to start.</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <Link key={f.name} to={f.to} className="group rounded-xl border border-white/10 bg-navy-900/70 p-5 transition hover:-translate-y-1 hover:border-cyan-glow/40">
              <span className="text-2xl" aria-hidden="true">{f.icon}</span>
              <h3 className="mt-3 font-semibold group-hover:text-cyan-glow">{f.name}</h3>
              <p className="mt-1 text-sm text-slate-400">{f.text}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* JOBGUARD VIDEO */}
      <section className="border-y border-white/10 bg-navy-900/50 py-16" aria-labelledby="jobguard">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 lg:grid-cols-2">
          <div>
            <p className="text-sm text-cyan-glow">JobGuard AI</p>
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
            <li>✔ If a check cannot run, you get an error, never a fake result.</li>
          </ul>
        </div>
        <img src="/images/ai-robot.webp" width={1279} height={720} loading="lazy" alt="A robot touching a glowing shield and keyhole symbol" className="glow-card rounded-2xl border border-white/10" />
      </section>

      {/* PRIVACY */}
      <section className="mx-auto max-w-6xl px-6 pb-20" aria-labelledby="privacy">
        <div className="rounded-2xl border border-white/10 bg-navy-900/70 p-8">
          <h2 id="privacy" className="text-2xl font-bold">Our privacy commitments</h2>
          <div className="mt-4 grid gap-4 text-sm text-slate-300 sm:grid-cols-3">
            <p><strong className="text-white">Checks run on your device.</strong> Your messages, offers and images are not uploaded to us.</p>
            <p><strong className="text-white">You control your history.</strong> Only a short summary is kept, in your browser. It deletes itself after 7, 30 or 90 days, or turn saving off.</p>
            <p><strong className="text-white">We never open your links.</strong> We inspect the address text only.</p>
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
