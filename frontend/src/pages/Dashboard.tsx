import { useState } from 'react'
import { Link } from 'react-router-dom'
import GuestNote from '../components/GuestNote'
import { RISK, TYPE_NAME } from '../components/riskLabels'
import { useAuth } from '../context/AuthContext'
import type { InputType, RiskLabel } from '../engine/types'
import { getHabits, getPreferences, getSummary, saveHabits } from '../store/reports'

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
  const { user } = useAuth()
  const data = getSummary()
  const preferences = getPreferences()
  const [habits, setHabits] = useState(getHabits)

  const maxDay = Math.max(1, ...data.daily.map((d) => d.count))
  const dailyTotal = data.daily.reduce((s, d) => s + d.count, 0)

  function toggleHabit(i: number) {
    const next = habits.includes(i) ? habits.filter((h) => h !== i) : [...habits, i]
    setHabits(next)
    try {
      saveHabits(next)
    } catch {
      /* storage is full: the tick still shows until the page is left */
    }
  }

  return (
    <section className="mx-auto max-w-5xl px-6 py-10">
      <h1 className="text-3xl font-bold">Hi, <span className="text-gradient">{user?.displayName ?? 'there'}</span></h1>
      <p className="mt-1 text-slate-400">Your personal safety overview. Only you can see this.</p>

      <GuestNote />

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Checks saved" value={data.total} hint="Across all tools" />
            <Stat label="Last 7 days" value={data.last7Days} />
            <Stat label="High concern" value={data.byRisk.high_concern ?? 0} hint="Results that needed care" />
            <Stat
              label="Saving"
              value={preferences.saveReports ? `${preferences.retentionDays} days` : 'Off'}
              hint={preferences.saveReports ? 'How long new reports are kept' : 'New results are not saved'}
            />
          </div>

          {data.total === 0 ? (
            <div className="mt-6 rounded-xl border border-white/10 bg-navy-900/70 p-6 text-slate-300">
              <p>
                {preferences.saveReports
                  ? 'You have no saved checks yet. Run a check and your overview will appear here.'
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
                    {(Object.keys(RISK) as RiskLabel[]).map((key) => {
                      const r = RISK[key]
                      const n = data.byRisk[key] ?? 0
                      const pct = data.total ? Math.round((n / data.total) * 100) : 0
                      return (
                        <li key={key}>
                          <div className="flex justify-between text-sm">
                            <span>{r.text}</span><span className="text-slate-400">{n}</span>
                          </div>
                          <div className="mt-1 h-2 rounded bg-white/10" role="presentation">
                            <div className={`h-2 rounded ${r.bar}`} style={{ width: `${pct}%` }} />
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                  <p className="mt-4 text-xs text-slate-500">
                    By type: {(Object.keys(data.byType) as InputType[]).map((k) => `${TYPE_NAME[k].many} ${data.byType[k]}`).join(' · ')}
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
                      <span className={`rounded border px-2 py-0.5 text-xs ${RISK[r.riskLabel].style}`}>{RISK[r.riskLabel].text}</span>
                      <span className="text-slate-300">{TYPE_NAME[r.inputType].one}</span>
                      <span className="text-xs text-slate-500">{new Date(r.createdAt).toLocaleString()}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}

          <div className="mt-4 rounded-xl border border-white/10 bg-navy-900/70 p-5">
            <h2 className="font-semibold">My safety habits</h2>
            <p className="mt-1 text-xs text-slate-500">{habits.length} of {HABITS.length} done. Your ticks are saved.</p>
            <ul className="mt-3 space-y-2">
              {HABITS.map((h, i) => (
                <li key={h} className="flex gap-3 text-sm">
                  <input id={`habit-${i}`} type="checkbox" checked={habits.includes(i)} onChange={() => toggleHabit(i)} className="mt-1 h-4 w-4 accent-cyan-400" />
                  <label htmlFor={`habit-${i}`} className={habits.includes(i) ? 'text-slate-500 line-through' : 'text-slate-200'}>{h}</label>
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
    </section>
  )
}



