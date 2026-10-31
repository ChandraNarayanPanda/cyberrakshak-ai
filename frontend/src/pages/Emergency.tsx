import { useState } from 'react'
import EmergencyHero from '../components/EmergencyHero'

type Pathway = {
  id: string
  icon: string
  title: string
  intro: string
  steps: string[]
}

const PATHWAYS: Pathway[] = [
  {
    id: 'money',
    icon: '💸',
    title: 'I lost money or saw an unauthorized transaction',
    intro: 'Speed matters. Act in the next few minutes if you can.',
    steps: [
      'Call your bank or payment app (UPI, card, wallet) right now. Ask them to block the card or account and raise a dispute. Use the number printed on your card or inside the official app.',
      'Call the national cyber crime helpline 1930 as soon as possible, and report on cybercrime.gov.in.',
      'Take screenshots of the transaction, the chat, the number, the UPI ID and any links. Do not delete the chat.',
      'Do not send more money for "fees" to release or recover your money. Fake recovery agents target victims.',
      'Change the passwords and PIN of the affected app and your email from a device you trust.',
    ],
  },
  {
    id: 'account',
    icon: '🔐',
    title: 'My social media or email account was taken over',
    intro: 'Secure the account first, then warn people.',
    steps: [
      'On a trusted device, open the service in the official app or by typing its address yourself. Change the password.',
      'Use "log out of all devices" in the security settings to remove the attacker.',
      'Turn on two-factor authentication, preferably with an authenticator app instead of SMS.',
      'Check your recovery email and phone number. Remove any you do not recognize.',
      'If you cannot log in, use the service\'s official account-recovery page. Do not trust "recovery helpers" who contact you.',
      'Warn your contacts not to click links or send money if they get messages from your account.',
    ],
  },
  {
    id: 'credentials',
    icon: '🔢',
    title: 'I shared an OTP, PIN, password or card details',
    intro: 'Assume the details are in the wrong hands and lock things down.',
    steps: [
      'Call your bank now and ask them to block the card or account and check recent transactions.',
      'Change your UPI PIN, net-banking password and any other account that uses the same password.',
      'Check your bank and card statements for transactions you do not recognize.',
      'Call 1930 and report on cybercrime.gov.in, especially if any money moved.',
      'Never share OTPs or PINs again, even with someone who says they are from the bank.',
    ],
  },
  {
    id: 'documents',
    icon: '🪪',
    title: 'I sent ID documents (Aadhaar, PAN, passport, selfie)',
    intro: 'Your documents can be misused to open accounts or loans, so watch for that.',
    steps: [
      'Save evidence of who you sent the documents to and when (chat screenshots, email).',
      'Report on cybercrime.gov.in. If a job was the reason, also tell the platform where you saw it.',
      'Consider locking your Aadhaar biometrics through the official UIDAI website or the mAadhaar app.',
      'Check your credit report from time to time for loans or cards you did not apply for.',
      'Watch for calls and messages that use your details. They may be attempts to trick you further.',
    ],
  },
  {
    id: 'blackmail',
    icon: '🛟',
    title: 'Someone is blackmailing or threatening me',
    intro: 'This is not your fault. Many people are targeted, and help is available.',
    steps: [
      'Do not pay and do not send more photos or videos. Payment usually leads to more demands.',
      'Stop replying. Keep screenshots of the messages, usernames, phone numbers and links as evidence.',
      'Report the account to the platform (Instagram, WhatsApp, Telegram and others have report options).',
      'Report on cybercrime.gov.in or call 1930. If intimate images are involved, StopNCII.org can help stop their spread on supported platforms.',
      'Tell someone you trust, such as a family member, friend or counselor. You do not have to handle this alone.',
      'If you feel in immediate danger, or you are thinking of harming yourself, call 112 (India emergency number) right away.',
    ],
  },
  {
    id: 'device',
    icon: '📱',
    title: 'I installed a suspicious app (for example AnyDesk or an APK)',
    intro: 'Cut the attacker\'s access first.',
    steps: [
      'Turn off Wi-Fi and mobile data right away to cut the connection.',
      'Uninstall the app (remote-access apps like AnyDesk or TeamViewer, or any unknown APK).',
      'From a different, trusted device, change your banking, email and social media passwords.',
      'Call your bank and ask them to check for suspicious activity.',
      'Run a security scan (for example Google Play Protect on Android). If you are unsure the phone is clean, back up your photos and do a factory reset.',
    ],
  },
  {
    id: 'job',
    icon: '💼',
    title: 'I paid a fee for a fake job or internship',
    intro: 'Real employers do not charge you to hire you.',
    steps: [
      'Stop all further payments, even small ones for "kits", "training" or "refundable deposits".',
      'Save the offer letter, receipts, chats, recruiter number, email and company name.',
      'Call your bank or payment app and tell them the payment was fraud. Then call 1930 and report on cybercrime.gov.in.',
      'Report the job post to the website where you found it (LinkedIn, Naukri, Telegram group and so on).',
      'Tell your college placement cell so other students are warned.',
    ],
  },
]

const SOURCES = ['WhatsApp', 'Telegram', 'Instagram', 'SMS', 'Phone call', 'Email', 'Website or link', 'Other']
const METHODS = ['UPI', 'Debit or credit card', 'Net banking', 'Cash or other', 'No money lost']

function EmergencyContent() {
  const [selected, setSelected] = useState<string>(PATHWAYS[0].id)
  const [done, setDone] = useState<Record<string, boolean>>({})
  const [when, setWhen] = useState('')
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState(METHODS[0])
  const [source, setSource] = useState(SOURCES[0])
  const [what, setWhat] = useState('')
  const [summary, setSummary] = useState('')
  const [copied, setCopied] = useState(false)

  const pathway = PATHWAYS.find((p) => p.id === selected) ?? PATHWAYS[0]

  function choose(id: string) {
    setSelected(id)
    setDone({})
    setSummary('')
  }

  function buildSummary() {
    const lines = [
      'INCIDENT SUMMARY (prepared on my device)',
      `Type of incident: ${pathway.title}`,
      `Date and time: ${when || 'not provided'}`,
      `How it started: ${source}`,
      `Payment method: ${method}`,
      `Amount lost (INR): ${amount || 'not provided'}`,
      '',
      'What happened:',
      what || 'not provided',
      '',
      'Evidence I have saved: screenshots, chat, number or UPI ID, transaction receipt',
      'Reports made: bank/payment app, 1930 helpline, cybercrime.gov.in (tick what applies)',
    ]
    setSummary(lines.join('\n'))
    setCopied(false)
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(summary)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  const completed = pathway.steps.filter((_, i) => done[`${selected}-${i}`]).length

  return (
    <section className="mx-auto max-w-4xl px-6 py-10">
      <h2 id="steps" className="scroll-mt-24 text-2xl font-bold">Your next steps</h2>
      <p className="mt-2 text-slate-300">
        If you think you were scammed, stay calm and follow the steps below. You are not alone, and it can happen to anyone.
      </p>

      <div className="mt-6 rounded-xl border border-red-500/40 bg-red-500/10 p-5">
        <p className="text-sm text-red-200">In India, if money is involved, act fast:</p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <a href="tel:1930" className="rounded-lg bg-red-600 px-5 py-2.5 font-semibold hover:bg-red-500">📞 Call 1930</a>
          <a href="https://cybercrime.gov.in/" target="_blank" rel="noreferrer" className="rounded-lg border border-white/30 px-5 py-2.5 hover:border-cyan-glow hover:text-cyan-glow">
            Report on cybercrime.gov.in ↗
          </a>
        </div>
        <p className="mt-3 text-xs text-red-200/80">
          Fast reporting improves the chances of action, but recovery of money cannot be guaranteed.
        </p>
      </div>

      <h2 className="mt-10 text-xl font-semibold">What happened?</h2>
      <div className="mt-3 grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Type of incident">
        {PATHWAYS.map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={selected === p.id}
            onClick={() => choose(p.id)}
            className={`rounded-lg border p-3 text-left text-sm transition ${
              selected === p.id
                ? 'border-cyan-glow bg-cyan-glow/10 text-white'
                : 'border-white/10 bg-navy-900/60 backdrop-blur-md text-slate-300 hover:border-cyan-glow/40'
            }`}
          >
            <span className="mr-2" aria-hidden="true">{p.icon}</span>{p.title}
          </button>
        ))}
      </div>

      <div className="mt-8 rounded-xl border border-white/10 bg-navy-900/60 backdrop-blur-md p-6">
        <h3 className="text-lg font-semibold">{pathway.title}</h3>
        <p className="mt-1 text-sm text-slate-400">{pathway.intro}</p>
        <p className="mt-3 text-xs text-cyan-glow">{completed} of {pathway.steps.length} steps done</p>
        <ol className="mt-3 space-y-3">
          {pathway.steps.map((s, i) => {
            const key = `${selected}-${i}`
            return (
              <li key={key} className="flex gap-3">
                <input
                  id={key}
                  type="checkbox"
                  checked={!!done[key]}
                  onChange={(e) => setDone({ ...done, [key]: e.target.checked })}
                  className="mt-1 h-4 w-4 accent-cyan-400"
                />
                <label htmlFor={key} className={`text-sm ${done[key] ? 'text-slate-500 line-through' : 'text-slate-200'}`}>
                  <strong className="mr-1 text-slate-400">{i + 1}.</strong>{s}
                </label>
              </li>
            )
          })}
        </ol>
      </div>

      <div className="mt-8 rounded-xl border border-white/10 bg-navy-900/60 backdrop-blur-md p-6">
        <h3 className="text-lg font-semibold">Prepare an incident summary</h3>
        <p className="mt-1 text-sm text-slate-400">
          Useful when you call your bank or file a report. This is built in your browser only. Nothing is sent or saved.
          Do not enter passwords, OTPs, PINs or full card numbers.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="when" className="block text-sm text-slate-300">Date and time</label>
            <input id="when" value={when} onChange={(e) => setWhen(e.target.value)} placeholder="e.g. 29 Oct 2026, around 3 pm" className="mt-1 w-full rounded-md border border-slate-700 bg-navy-950 p-2.5 text-sm focus:border-cyan-400 focus:outline-none" />
          </div>
          <div>
            <label htmlFor="amount" className="block text-sm text-slate-300">Amount lost (INR)</label>
            <input id="amount" value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="numeric" placeholder="e.g. 4999" className="mt-1 w-full rounded-md border border-slate-700 bg-navy-950 p-2.5 text-sm focus:border-cyan-400 focus:outline-none" />
          </div>
          <div>
            <label htmlFor="method" className="block text-sm text-slate-300">Payment method</label>
            <select id="method" value={method} onChange={(e) => setMethod(e.target.value)} className="mt-1 w-full rounded-md border border-slate-700 bg-navy-950 p-2.5 text-sm focus:border-cyan-400 focus:outline-none">
              {METHODS.map((m) => <option key={m}>{m}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="source" className="block text-sm text-slate-300">Where did it start?</label>
            <select id="source" value={source} onChange={(e) => setSource(e.target.value)} className="mt-1 w-full rounded-md border border-slate-700 bg-navy-950 p-2.5 text-sm focus:border-cyan-400 focus:outline-none">
              {SOURCES.map((m) => <option key={m}>{m}</option>)}
            </select>
          </div>
        </div>
        <label htmlFor="what" className="mt-3 block text-sm text-slate-300">What happened, in your own words</label>
        <textarea id="what" value={what} onChange={(e) => setWhat(e.target.value)} rows={4} maxLength={1500} className="mt-1 w-full rounded-md border border-slate-700 bg-navy-950 p-2.5 text-sm focus:border-cyan-400 focus:outline-none" />
        <button type="button" onClick={buildSummary} className="mt-3 rounded-md bg-electric px-5 py-2.5 font-medium hover:bg-blue-500">
          Create summary
        </button>

        {summary && (
          <div className="mt-4">
            <pre className="whitespace-pre-wrap rounded-md border border-slate-700 bg-navy-950 p-4 text-xs text-slate-200">{summary}</pre>
            <button type="button" onClick={copy} className="mt-2 rounded-md border border-white/20 px-4 py-2 text-sm hover:border-cyan-glow hover:text-cyan-glow">
              {copied ? 'Copied ✔' : 'Copy summary'}
            </button>
          </div>
        )}
      </div>

      <p className="mt-8 text-xs text-slate-500">
        This page gives general safety guidance. It is not legal, financial or medical advice. For your specific situation,
        speak to your bank, the police or a qualified professional.
      </p>
    </section>
  )
}


export default function Emergency() {
  return (
    <div className="relative isolate">
      <div className="emergency-bg" aria-hidden="true" />
      <EmergencyHero />
      <EmergencyContent />
      <a
        href="tel:1930"
        className="fixed bottom-4 left-4 z-30 rounded-full bg-red-600 px-5 py-3 text-sm font-semibold shadow-lg shadow-red-900/50 sm:hidden"
        aria-label="Call the cyber crime helpline 1930"
      >
        📞 1930
      </a>
    </div>
  )
}

