import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import LoginPrompt from '../components/LoginPrompt'
import { getSummary, type Summary } from '../services/api'

const RISK_ROWS = [
  { key: 'flagged_unsafe', label: 'Flagged by Google (when checked)', bar: 'bg-red-700' },
  { key: 'high_concern', label: 'High concern', bar: 'bg-red-500' },
  { key: 'caution', label: 'Caution', bar: 'bg-amber-500' },
  { key: 'no_significant_indicators', label: 'No significant indicators', bar: 'bg-cyan-500' },
  { key: 'unable_to_determine', label: 'Unable to determine', bar: 'bg-slate-500' },
] as const

const BADGE = {
  flagged_unsafe: 'border-red-600 bg-red-600/15 text-red-200',
  high_concern: 'border-red-500 bg-red-500/10 text-red-300',
  caution: 'border-amber-500 bg-amber-500/10 text-amber-300',
  no_significant_indicators: 'border-cyan-500 bg-cyan-500/10 text-cyan-300',
  unable_to_determine: 'border-slate-500 bg-slate-500/10 text-slate-300',
} as const

const TYPE_NAME: Record<string, string> = { text: 'Messages', url: 'Links', job: 'Job offers', qr: 'QR codes', screenshot: 'Screenshots' }

const HABITS = [
  'Turn on two-factor authentication for my email and banking apps',
  'Use a different password for each important account',
  'Never share OTPs, UPI PINs or CVV with anyone',
  'Open bank and shopping sites by typing the address myself',
  'Keep my phone and apps updated',
  'Save the cyber crime helpline 1930 in my phone',
]

function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-navy-900/70 p-4">
      <p className="text-xs uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 text-3xl font-bold">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  )
}

export default function Dashboard() {
  const { user, loading: authLoading } = useAuth()
  const [data, setData] = useState<Summary | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [habits, setHabits] = useState<Record<number, boolean>>({})

  useEffect(() => {
    if (!user) return
    getSummary().then(setData).catch((e) => setError(e instanceof Error ? e.message : 'Could not load your dashboard.'))
  }, [user])

  if (authLoading) return <section className="mx-auto max-w-5xl px-6 py-10 text-slate-400">Loading…</section>
  if (!user) return <LoginPrompt title="Dashboard" />

  const maxDay = Math.max(1, ...(data?.daily.map((d) => d.count) ?? [1]))
  const dailyTotal = data?.daily.reduce((s, d) => s + d.count, 0) ?? 0

  return (
    <section className="mx-auto max-w-5xl px-6 py-10">
      <h1 className="text-3xl font-bold">Hi, <span className="text-gradient">{user.displayName}</span></h1>
      <p className="mt-1 text-slate-400">Your personal safety overview. Only you can see this.</p>

      {error && <p role="alert" className="mt-4 rounded-md border border-red-500 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
      {!data && !error && <p className="mt-6 text-slate-400">Loading your dashboard…</p>}

      {data && (
        <>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Checks saved" value={data.total} hint="Messages, links and job offers" />
            <Stat label="Last 7 days" value={data.last7Days} />
            <Stat label="High concern" value={data.byRisk.high_concern ?? 0} hint="Results that needed care" />
            <Stat
              label="Saving"
              value={data.preferences.saveReports ? `${data.preferences.retentionDays} days` : 'Off'}
              hint={data.preferences.saveReports ? 'How long new reports are kept' : 'New results are not saved'}
            />
          </div>

          {data.total === 0 ? (
            <div className="mt-6 rounded-xl border border-white/10 bg-navy-900/70 p-6 text-slate-300">
              <p>
                {data.preferences.saveReports
                  ? 'You have no saved checks yet. Run a check while logged in and your overview will appear here.'
                  : 'Saving is turned off, so nothing is stored. You can turn it on in the Privacy Center.'}
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link to="/analyze" className="rounded-md bg-electric px-4 py-2 text-sm font-medium hover:bg-blue-500">Check a message or link</Link>
                <Link to="/jobguard" className="rounded-md border border-white/20 px-4 py-2 text-sm hover:border-cyan-glow">Check a job offer</Link>
              </div>
            </div>
          ) : (
            <>
              <div className="mt-6 grid gap-4 lg:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-navy-900/70 p-5">
                  <h2 className="font-semibold">Results by risk label</h2>
                  <ul className="mt-3 space-y-3">
                    {RISK_ROWS.map((r) => {
                      const n = data.byRisk[r.key] ?? 0
                      const pct = data.total ? Math.round((n / data.total) * 100) : 0
                      return (
                        <li key={r.key}>
                          <div className="flex justify-between text-sm">
                            <span>{r.label}</span><span className="text-slate-400">{n}</span>
                          </div>
                          <div className="mt-1 h-2 rounded bg-white/10" role="presentation">
                            <div className={`h-2 rounded ${r.bar}`} style={{ width: `${pct}%` }} />
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                  <p className="mt-4 text-xs text-slate-500">
                    By type: {Object.entries(data.byType).map(([k, v]) => `${TYPE_NAME[k] ?? k} ${v}`).join(' · ')}
                  </p>
                </div>

                <div className="rounded-xl border border-white/10 bg-navy-900/70 p-5">
                  <h2 className="font-semibold">Scam categories you ran into</h2>
                  {data.byCategory.length === 0 ? (
                    <p className="mt-3 text-sm text-slate-400">No scam categories were flagged in your checks.</p>
                  ) : (
                    <ul className="mt-3 space-y-2 text-sm">
                      {data.byCategory.map((c) => (
                        <li key={c.name} className="flex justify-between rounded-md bg-white/5 px-3 py-2">
                          <span className="capitalize">{c.name.replaceAll('_', ' ')}</span>
                          <span className="text-slate-400">{c.count}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="mt-4 text-xs text-slate-500">Categories are possible types suggested by warning signs, not confirmed scams.</p>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-white/10 bg-navy-900/70 p-5">
                <h2 className="font-semibold">Checks in the last 14 days</h2>
                {dailyTotal === 0 ? (
                  <p className="mt-3 text-sm text-slate-400">No checks in the last 14 days.</p>
                ) : (
                  <div className="mt-4 flex h-32 items-end gap-1.5" role="img" aria-label={`Bar chart: ${dailyTotal} checks in the last 14 days`}>
                    {data.daily.map((d) => (
                      <div key={d.date} className="flex flex-1 flex-col items-center justify-end gap-1" title={`${d.date}: ${d.count}`}>
                        <span className="text-[10px] text-slate-500">{d.count || ''}</span>
                        <div className="w-full rounded-t bg-gradient-to-t from-electric to-cyan-glow" style={{ height: `${Math.max(d.count ? 6 : 2, (d.count / maxDay) * 96)}px`, opacity: d.count ? 1 : 0.2 }} />
                      </div>
                    ))}
                  </div>
                )}
                <p className="mt-2 text-xs text-slate-500">Dates use Indian Standard Time.</p>
              </div>

              <div className="mt-4 rounded-xl border border-white/10 bg-navy-900/70 p-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold">Recent checks</h2>
                  <Link to="/my-reports" className="text-sm text-cyan-glow underline">View all</Link>
                </div>
                <ul className="mt-3 space-y-2">
                  {data.recent.map((r) => (
                    <li key={r.id} className="flex flex-wrap items-center gap-2 rounded-md bg-white/5 px-3 py-2 text-sm">
                      <span className={`rounded border px-2 py-0.5 text-xs ${BADGE[r.riskLabel]}`}>{r.riskLabel.replaceAll('_', ' ')}</span>
                      <span className="text-slate-300">{TYPE_NAME[r.inputType] ?? r.inputType}</span>
                      <span className="text-xs text-slate-500">{new Date(r.createdAt).toLocaleString()}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}

          <div className="mt-4 rounded-xl border border-white/10 bg-navy-900/70 p-5">
            <h2 className="font-semibold">My safety habits</h2>
            <p className="mt-1 text-xs text-slate-500">A personal checklist. Ticks are not saved if you leave this page.</p>
            <ul className="mt-3 space-y-2">
              {HABITS.map((h, i) => (
                <li key={h} className="flex gap-3 text-sm">
                  <input id={`habit-${i}`} type="checkbox" checked={!!habits[i]} onChange={(e) => setHabits({ ...habits, [i]: e.target.checked })} className="mt-1 h-4 w-4 accent-cyan-400" />
                  <label htmlFor={`habit-${i}`} className={habits[i] ? 'text-slate-500 line-through' : 'text-slate-200'}>{h}</label>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 flex flex-wrap gap-3 text-sm">
            <Link to="/analyze" className="rounded-md bg-electric px-4 py-2 font-medium hover:bg-blue-500">Analyze</Link>
            <Link to="/jobguard" className="rounded-md border border-white/20 px-4 py-2 hover:border-cyan-glow">JobGuard</Link>
            <Link to="/emergency" className="rounded-md border border-white/20 px-4 py-2 hover:border-cyan-glow">Emergency</Link>
            <Link to="/privacy-center" className="rounded-md border border-white/20 px-4 py-2 hover:border-cyan-glow">Privacy Center</Link>
          </div>
        </>
      )}
    </section>
  )
}



