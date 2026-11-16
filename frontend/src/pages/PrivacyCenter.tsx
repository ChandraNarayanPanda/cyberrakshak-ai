import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import LoginPrompt from '../components/LoginPrompt'
import { deleteAccount, deleteAllReports, exportMyData, getSummary, updatePreferences, type Preferences } from '../services/api'

const box = 'rounded-xl border border-white/10 bg-navy-900/70 p-5'

export default function PrivacyCenter() {
  const { user, loading: authLoading, logout } = useAuth()
  const navigate = useNavigate()
  const [prefs, setPrefs] = useState<Preferences | null>(null)
  const [msg, setMsg] = useState<{ type: 'ok' | 'error'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [password, setPassword] = useState('')

  useEffect(() => {
    if (!user) return
    getSummary().then((s) => setPrefs(s.preferences)).catch((e) => setMsg({ type: 'error', text: e instanceof Error ? e.message : 'Could not load settings.' }))
  }, [user])

  if (authLoading) return <section className="mx-auto max-w-3xl px-6 py-10 text-slate-400">Loading…</section>
  if (!user) return <LoginPrompt title="Privacy Center" />

  async function run(action: () => Promise<string>) {
    setBusy(true)
    setMsg(null)
    try {
      setMsg({ type: 'ok', text: await action() })
    } catch (e) {
      setMsg({ type: 'error', text: e instanceof Error ? e.message : 'Something went wrong.' })
    } finally {
      setBusy(false)
    }
  }

  const savePrefs = () =>
    run(async () => {
      if (!prefs) return ''
      const r = await updatePreferences(prefs)
      setPrefs(r.preferences)
      return 'Settings saved. They apply to new checks.'
    })

  const doExport = () =>
    run(async () => {
      const data = await exportMyData()
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'cyberrakshak-my-data.json'
      a.click()
      URL.revokeObjectURL(url)
      return 'Your data file was downloaded.'
    })

  const doDeleteReports = () => {
    if (!window.confirm('Delete ALL your saved reports permanently? This cannot be undone.')) return
    return run(async () => {
      const r = await deleteAllReports()
      return `Deleted ${r.deleted} report${r.deleted === 1 ? '' : 's'}.`
    })
  }

  const doDeleteAccount = () => {
    if (!window.confirm('Delete your account and all your reports permanently? This cannot be undone.')) return
    return run(async () => {
      await deleteAccount(password)
      await logout()
      navigate('/')
      return 'Account deleted.'
    })
  }

  return (
    <section className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="text-3xl font-bold">Privacy <span className="text-gradient">Center</span></h1>
      <p className="mt-2 text-slate-300">You control what we keep. Nothing here is hidden.</p>

      {msg && (
        <p role={msg.type === 'error' ? 'alert' : 'status'} className={`mt-4 rounded-md border p-3 text-sm ${msg.type === 'error' ? 'border-red-500 bg-red-500/10 text-red-300' : 'border-cyan-500 bg-cyan-500/10 text-cyan-300'}`}>
          {msg.text}
        </p>
      )}

      <div className={`${box} mt-6`}>
        <h2 className="font-semibold">What we store</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-300">
          <li>Your name, email and a <strong>hashed</strong> password (never the password itself).</li>
          <li>For each saved check: the result label, categories, warning titles and short evidence snippets (long numbers are hidden).</li>
          <li>If you send feedback on a result: your choice and optional note (up to 500 characters). It is kept for 180 days and is deleted with your reports or account.</li>
          <li>If you send a community report: the item you reported (phone numbers, UPI IDs and emails only as a protected code), the category and your note. Your name is never shown. If you delete your account, you are removed from your reports.</li>
          <li><strong>Not stored:</strong> the full message, offer text or link you submitted.</li>
          <li>Data is kept in a cloud database (MongoDB Atlas). Checks are analyzed by our own servers, and links are never opened. <strong>One exception, only if you tick it:</strong> the optional reputation check sends that link's address to Google Safe Browsing.</li>
        </ul>
      </div>

      <div className={`${box} mt-4`}>
        <h2 className="font-semibold">Saving and retention</h2>
        {!prefs ? (
          <p className="mt-2 text-sm text-slate-400">Loading settings…</p>
        ) : (
          <>
            <div className="mt-3 flex gap-3">
              <input id="save" type="checkbox" checked={prefs.saveReports} onChange={(e) => setPrefs({ ...prefs, saveReports: e.target.checked })} className="mt-1 h-4 w-4 accent-cyan-400" />
              <label htmlFor="save" className="text-sm">
                Save my check results to My Reports
                <span className="block text-xs text-slate-500">Turn this off and new results are shown to you but never stored.</span>
              </label>
            </div>
            <div className="mt-4">
              <label htmlFor="ret" className="block text-sm text-slate-300">Delete new reports automatically after</label>
              <select id="ret" value={prefs.retentionDays} onChange={(e) => setPrefs({ ...prefs, retentionDays: Number(e.target.value) as Preferences['retentionDays'] })} className="mt-1 rounded-md border border-slate-700 bg-navy-950 p-2.5 text-sm focus:border-cyan-400 focus:outline-none">
                <option value={7}>7 days</option>
                <option value={30}>30 days</option>
                <option value={90}>90 days</option>
              </select>
              <p className="mt-1 text-xs text-slate-500">Applies to new checks. Existing reports keep their original expiry.</p>
            </div>
            <button type="button" onClick={savePrefs} disabled={busy} className="mt-4 rounded-md bg-electric px-5 py-2 text-sm font-medium hover:bg-blue-500 disabled:opacity-50">Save settings</button>
          </>
        )}
      </div>

      <div className={`${box} mt-4`}>
        <h2 className="font-semibold">Your data</h2>
        <div className="mt-3 flex flex-wrap gap-3">
          <button type="button" onClick={doExport} disabled={busy} className="rounded-md border border-white/20 px-4 py-2 text-sm hover:border-cyan-glow hover:text-cyan-glow disabled:opacity-50">Download my data (JSON)</button>
          <button type="button" onClick={doDeleteReports} disabled={busy} className="rounded-md border border-white/20 px-4 py-2 text-sm hover:border-red-400 hover:text-red-300 disabled:opacity-50">Delete all my reports</button>
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-red-500/40 bg-red-500/5 p-5">
        <h2 className="font-semibold text-red-200">Delete my account</h2>
        <p className="mt-1 text-sm text-slate-300">This permanently removes your account and all your reports. Enter your password to confirm.</p>
        <label htmlFor="pw" className="mt-3 block text-sm text-slate-300">Password</label>
        <input id="pw" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full max-w-xs rounded-md border border-slate-700 bg-navy-950 p-2.5 text-sm focus:border-red-400 focus:outline-none" />
        <button type="button" onClick={doDeleteAccount} disabled={busy || !password} className="mt-3 block rounded-md bg-red-600 px-5 py-2 text-sm font-medium hover:bg-red-500 disabled:opacity-40">Delete my account</button>
      </div>
    </section>
  )
}



