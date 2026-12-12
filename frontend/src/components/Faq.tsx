import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'

const FAQ: { q: string; a: ReactNode }[] = [
  {
    q: 'Is CyberRakshak AI free?',
    a: 'Yes. Every feature is free to use today, there are no ads, and you do not need an account to run a check.',
  },
  {
    q: 'Does a result mean a message is safe?',
    a: (
      <>
        No. "No significant indicators found" means our rules found nothing, not that the message is safe.
        Always check through an official website or phone number that you find yourself.
      </>
    ),
  },
  {
    q: 'How does the checking work? Is it real AI?',
    a: (
      <>
        The checks use a set of rules that look for known scam signs: requests for OTPs, threats to block accounts, "digital arrest" calls,
        fees for jobs, lookalike links and more. <strong className="text-white">No machine-learning model has been trained yet.</strong>{' '}
        Every warning shows the exact words that triggered it.
      </>
    ),
  },
  {
    q: 'Do you store what I paste?',
    a: (
      <>
        No. Checks run on your device, and your message, link or image is not uploaded to us. Your browser keeps a short result summary,
        including a few short matched phrases with long numbers hidden, so you can look back at it. You can turn that off. Details are in the{' '}
        <Link to="/privacy" className="text-cyan-glow underline">Privacy Policy</Link>.
      </>
    ),
  },
  {
    q: 'Do you open the links I check?',
    a: 'Never. We only read the text of the address. A link report also has a button that looks the website up on Google Safe Browsing. It opens on Google\'s site, and only if you click it.',
  },
  {
    q: 'Which languages work?',
    a: 'English only for now. If a message is mostly in Hindi, Odia or another non-English script, you will see "Unable to determine", not a calm result. Hindi written in English letters is checked with the English rules and may be missed. Hindi and Odia support is planned but not tested.',
  },
  {
    q: 'Can I see my history on another phone or computer?',
    a: (
      <>
        Your account and history live in the browser where you created them. To move them, open the{' '}
        <Link to="/privacy-center" className="text-cyan-glow underline">Privacy Center</Link>, download your data, and restore the file on the other device.
      </>
    ),
  },
  {
    q: 'I already lost money. What now?',
    a: (
      <>
        Call your bank first, then <a href="tel:1930" className="text-cyan-glow underline">1930</a> (India's cyber crime helpline), and report at{' '}
        <a href="https://cybercrime.gov.in/" target="_blank" rel="noreferrer" className="text-cyan-glow underline">cybercrime.gov.in</a>.
        Our <Link to="/emergency" className="text-cyan-glow underline">Emergency page</Link> has a step-by-step checklist.
      </>
    ),
  },
]

export default function Faq() {
  return (
    <section className="mx-auto max-w-4xl px-4 pb-16 sm:px-6" aria-labelledby="faq-title">
      <h2 id="faq-title" className="text-3xl font-bold">Frequently asked questions</h2>
      <div className="mt-6 space-y-3">
        {FAQ.map((item) => (
          <details key={item.q} className="group rounded-xl border border-white/10 bg-navy-900/70 open:border-cyan-glow/40">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-xl px-5 py-4 font-medium [&::-webkit-details-marker]:hidden">
              {item.q}
              <span className="text-cyan-glow transition-transform group-open:rotate-45" aria-hidden="true">+</span>
            </summary>
            <div className="px-5 pb-5 text-slate-300">{item.a}</div>
          </details>
        ))}
      </div>
    </section>
  )
}
