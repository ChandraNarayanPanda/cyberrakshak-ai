import { useState } from 'react'
import { Link } from 'react-router-dom'
import GuestNote from '../components/GuestNote'
import { defang, describeIndicator, type IndicatorNote } from '../engine/indicator'
import type { WatchCategory, WatchItem, WatchType } from '../store/storage'
import { addToWatchlist, findInWatchlist, listWatchlist, removeFromWatchlist } from '../store/watchlist'
import { errorText } from '../utils/errorText'

const TYPES: Record<WatchType, { label: string; placeholder: string }> = {
  phone: { label: 'Phone number', placeholder: '98765 43210' },
  url: { label: 'Link or website', placeholder: 'https://example.com/page' },
  upi: { label: 'UPI ID', placeholder: 'name@bank' },
  email: { label: 'Email address', placeholder: 'name@example.com' },
}

const CATEGORIES: Record<WatchCategory, string> = {
  scam_message: 'Scam message',
  scam_number: 'Suspicious phone call',
  phishing_link: 'Suspicious link',
  fake_job: 'Fake job or internship',
  impersonation: 'Impersonation',
  payment_request: 'Suspicious payment request',
}

const OFFICIAL = [
  { name: 'Lost money or shared bank details', action: 'Call 1930 now', href: 'tel:1930', text: "India's cyber crime helpline. Call your bank too: the first hours matter most." },
  { name: 'File a cyber crime complaint', action: 'Open cybercrime.gov.in ↗', href: 'https://cybercrime.gov.in/', text: 'The national portal for every kind of online crime, including blackmail.' },
  { name: 'Report a scam call, SMS or WhatsApp', action: 'Open Sanchar Saathi ↗', href: 'https://sancharsaathi.gov.in/', text: "Use Chakshu on the telecom department's portal to report suspected fraud calls and messages." },
]

const inputClass = 'mt-1 w-full rounded-md border border-slate-700 bg-navy-950 p-2.5 text-sm focus:border-cyan-400 focus:outline-none'
const smallButton = 'rounded-md border border-white/20 px-3 py-1.5 text-xs'

function complaintText(item: WatchItem): string {
  return [
    `Subject: Suspected online fraud (${CATEGORIES[item.category].toLowerCase()})`,
    '',
    'I want to report a suspected scam. Details:',
    `- ${TYPES[item.type].label}: ${item.value}`,
    `- Kind of scam: ${CATEGORIES[item.category]}`,
    `- Date I noted it: ${new Date(item.createdAt).toLocaleString('en-IN')}`,
    ...(item.note ? [`- What happened: ${item.note}`] : []),
    '- Money lost (if any): ',
    '- Transaction ID (if any): ',
    '',
    'I have kept screenshots and messages as evidence.',
  ].join('\n')
}

type Lookup = { type: WatchType; value: string; notes: IndicatorNote[]; saved: WatchItem | null }

export default function ScamWatch() {
  const [items, setItems] = useState(listWatchlist)
  const [type, setType] = useState<WatchType>('phone')
  const [value, setValue] = useState('')
  const [lookup, setLookup] = useState<Lookup | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [category, setCategory] = useState<WatchCategory>('scam_message')
  const [note, setNote] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  function reset() {
    setLookup(null)
    setError(null)
    setMessage(null)
  }

  function check(e: React.FormEvent) {
    e.preventDefault()
    reset()
    const notes = describeIndicator(type, value)
    if (notes) setLookup({ type, value, notes, saved: findInWatchlist(type, value) })
    else setError(`That does not look like a valid ${type === 'upi' ? 'UPI ID' : TYPES[type].label.toLowerCase()}.`)
  }

  function add(e: React.FormEvent) {
    e.preventDefault()
    if (!lookup) return
    try {
      addToWatchlist({ type: lookup.type, value: lookup.value, category, note })
      setItems(listWatchlist())
      reset()
      setValue('')
      setNote('')
      setMessage('Added to your watchlist. You will be reminded if you look it up again.')
    } catch (err) {
      setError(errorText(err))
    }
  }

  function remove(id: string) {
    if (!window.confirm('Remove this from your watchlist?')) return
    removeFromWatchlist(id)
    setItems(listWatchlist())
  }

  async function copyComplaint(item: WatchItem) {
    try {
      await navigator.clipboard.writeText(complaintText(item))
      setCopiedId(item.id)
    } catch {
      setError('Your browser did not allow copying. Please copy the details by hand.')
    }
  }

  const warnings = lookup?.notes.filter((n) => n.level === 'warning').length ?? 0

  return (
    <section className="mx-auto max-w-5xl px-6 py-10">
      <p className="text-sm text-cyan-glow">🛰️ Scam Watch</p>
      <h1 className="mt-1 text-4xl font-extrabold leading-tight">Check it. Note it. <span className="text-gradient">Report it.</span></h1>
      <p className="mt-3 max-w-2xl text-slate-300">
        Got a call, a payment request or an email you do not trust? Check the number, UPI ID, email or website, keep it on your own watchlist, and get a ready-made complaint for the official portals.
      </p>

      <div className="glow-card mt-8 rounded-xl border border-white/10 bg-navy-900/70 p-5">
        <h2 className="text-lg font-semibold">Look something up</h2>
        <form onSubmit={check} className="mt-3 grid gap-3 sm:grid-cols-[12rem_1fr_auto]">
          <div>
            <label htmlFor="look-type" className="block text-sm text-slate-300">Type</label>
            <select id="look-type" value={type} onChange={(e) => { setType(e.target.value as WatchType); reset() }} className={inputClass}>
              {(Object.keys(TYPES) as WatchType[]).map((t) => <option key={t} value={t}>{TYPES[t].label}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="look-value" className="block text-sm text-slate-300">{TYPES[type].label}</label>
            <input id="look-value" value={value} onChange={(e) => { setValue(e.target.value); reset() }} maxLength={300} placeholder={TYPES[type].placeholder} className={inputClass} />
          </div>
          <div className="flex items-end">
            <button type="submit" disabled={value.trim().length < 3} className="w-full rounded-md bg-electric px-5 py-2.5 text-sm font-medium hover:bg-blue-500 disabled:opacity-50">Check</button>
          </div>
        </form>

        {error && <p role="alert" className="mt-3 rounded-md border border-red-500 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
        {message && <p role="status" className="mt-3 rounded-md border border-cyan-500 bg-cyan-500/10 p-3 text-sm text-cyan-200">{message}</p>}

        {lookup && (
          <div className="mt-4 space-y-4">
            <div role="status" className={`rounded-md border p-4 text-sm ${warnings || lookup.saved ? 'border-amber-500 bg-amber-500/10' : 'border-slate-600 bg-slate-500/10'}`}>
              {lookup.saved && (
                <p className="mb-2 font-semibold text-amber-200">
                  ⚠️ This is on your watchlist since {new Date(lookup.saved.createdAt).toLocaleDateString()} ({CATEGORIES[lookup.saved.category].toLowerCase()}).
                </p>
              )}
              <p className="font-semibold">{warnings ? `${warnings} warning sign${warnings === 1 ? '' : 's'} found` : 'No warning signs in the text itself'}</p>
              {lookup.notes.length > 0 && (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-200">
                  {lookup.notes.map((n) => <li key={n.text}>{n.text}</li>)}
                </ul>
              )}
              <p className="mt-3 text-xs text-slate-400">This cannot tell who is behind it, and it never means "safe". Verify using contact details you find yourself.</p>
              {lookup.type === 'url' && (
                <Link to={`/analyze?link=${encodeURIComponent(lookup.value)}`} className="mt-2 inline-block text-cyan-glow underline">See the full link report →</Link>
              )}
            </div>

            {!lookup.saved && (
              <form onSubmit={add} className="rounded-md border border-white/10 bg-navy-950/60 p-4">
                <p className="font-medium">Suspicious? Add it to your watchlist</p>
                <div className="mt-2 grid gap-3 sm:grid-cols-[14rem_1fr]">
                  <div>
                    <label htmlFor="cat" className="block text-sm text-slate-300">What does it look like?</label>
                    <select id="cat" value={category} onChange={(e) => setCategory(e.target.value as WatchCategory)} className={inputClass}>
                      {(Object.keys(CATEGORIES) as WatchCategory[]).map((c) => <option key={c} value={c}>{CATEGORIES[c]}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="note" className="block text-sm text-slate-300">What happened? (optional)</label>
                    <input id="note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="They asked for an OTP to unblock my card" className={inputClass} />
                  </div>
                </div>
                <button type="submit" className="mt-3 rounded-md bg-electric px-4 py-2 text-sm font-medium hover:bg-blue-500">Add to my watchlist</button>
              </form>
            )}
          </div>
        )}
      </div>

      <h2 className="mt-10 text-xl font-semibold">Report it officially</h2>
      <p className="mt-1 text-sm text-slate-400">Only the authorities can block numbers and freeze money. Your report helps protect others too.</p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-3">
        {OFFICIAL.map((o) => (
          <li key={o.name} className="flex flex-col rounded-xl border border-white/10 bg-navy-900/70 p-4">
            <p className="font-semibold">{o.name}</p>
            <p className="mt-1 flex-1 text-sm text-slate-400">{o.text}</p>
            <a href={o.href} {...(o.href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})} className="mt-3 inline-block text-sm text-cyan-glow underline">{o.action}</a>
          </li>
        ))}
      </ul>

      <h2 className="mt-10 text-xl font-semibold">My watchlist</h2>
      <p className="mt-1 text-sm text-slate-400">Private to you. It is kept in this browser.</p>
      <GuestNote />
      {items.length === 0 ? (
        <p className="mt-4 rounded-xl border border-white/10 bg-navy-900/70 p-6 text-slate-400">Nothing here yet. Look up a number, UPI ID, email or website above, then add it.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {items.map((item) => (
            <li key={item.id} className="rounded-xl border border-white/10 bg-navy-900/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="break-all font-mono text-sm text-cyan-200">{defang(item.type, item.value)}</p>
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs">{CATEGORIES[item.category]}</span>
              </div>
              {item.note && <p className="mt-2 break-words text-sm text-slate-300">{item.note}</p>}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => void copyComplaint(item)} className={`${smallButton} hover:border-cyan-glow hover:text-cyan-glow`}>{copiedId === item.id ? 'Complaint copied ✓' : 'Copy a complaint text'}</button>
                <button type="button" onClick={() => remove(item.id)} className={`${smallButton} hover:border-red-400 hover:text-red-300`}>Remove</button>
                <span className="text-xs text-slate-500">{TYPES[item.type].label} · added {new Date(item.createdAt).toLocaleDateString()}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
