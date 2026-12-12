import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import GuestNote from '../components/GuestNote'
import PasswordInput from '../components/PasswordInput'
import { useAuth } from '../context/AuthContext'
import { deleteAllReports, exportData, getPreferences, importData, savePreferences } from '../store/reports'
import type { Preferences } from '../store/storage'
import { errorText } from '../utils/errorText'

const box = 'rounded-xl border border-white/10 bg-navy-900/70 p-5'
const MAX_BACKUP_BYTES = 5 * 1024 * 1024

export default function PrivacyCenter() {
  const { user, deleteAccount } = useAuth()
  const navigate = useNavigate()
  const [prefs, setPrefs] = useState(getPreferences)
  const [msg, setMsg] = useState<{ type: 'ok' | 'error'; text: string } | null>(null)
  const [password, setPassword] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  async function run(action: () => string | Promise<string>) {
    setMsg(null)
    try {
      setMsg({ type: 'ok', text: await action() })
    } catch (e) {
      setMsg({ type: 'error', text: errorText(e) })
    }
  }

  const savePrefs = () =>
    run(() => {
      savePreferences(prefs)
      return 'Settings saved. They apply to new checks.'
    })

  const doExport = () =>
    run(() => {
      const url = URL.createObjectURL(new Blob([JSON.stringify(exportData(), null, 2)], { type: 'application/json' }))
      const a = document.createElement('a')
      a.href = url
      a.download = 'cyberrakshak-my-data.json'
      a.click()
      URL.revokeObjectURL(url)
      return 'Your data file was downloaded.'
    })

  const doImport = (file: File) =>
    run(async () => {
      if (file.size > MAX_BACKUP_BYTES) throw new Error('That file is too large to be a CyberRakshak AI backup.')
      const added = importData(await file.text())
      return added ? `Added ${added} item${added === 1 ? '' : 's'} from your backup.` : 'Nothing new was found in that backup.'
    })

  const doDeleteReports = () => {
    if (!window.confirm('Delete ALL your saved reports permanently? This cannot be undone.')) return
    void run(() => {
      const n = deleteAllReports()
      return `Deleted ${n} report${n === 1 ? '' : 's'}.`
    })
  }

  const doDeleteAccount = (e: React.FormEvent) => {
    e.preventDefault()
    if (!window.confirm('Delete your account and all your reports permanently? This cannot be undone.')) return
    void run(async () => {
      await deleteAccount(password)
      navigate('/')
      return 'Your account was deleted.'
    })
  }

  return (
    <section className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="text-3xl font-bold">Privacy <span className="text-gradient">Center</span></h1>
      <p className="mt-2 text-slate-300">You control what is kept. Nothing here is hidden.</p>
      <GuestNote />

      {msg && (
        <p role={msg.type === 'error' ? 'alert' : 'status'} className={`mt-4 rounded-md border p-3 text-sm ${msg.type === 'error' ? 'border-red-500 bg-red-500/10 text-red-300' : 'border-cyan-500 bg-cyan-500/10 text-cyan-300'}`}>
          {msg.text}
        </p>
      )}

      <div className={`${box} mt-6`}>
        <h2 className="font-semibold">What is stored, and where</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-300">
          <li>Everything below is stored <strong>in this browser, on this device</strong>. It is not sent to us.</li>
          <li>For each saved check: the result, categories, warning signs and short evidence snippets (long numbers are hidden).</li>
          <li>Your Scam Watch list, your ratings and your safety habits.</li>
          <li>If you have an account: your name, email and a <strong>hashed</strong> password (never the password itself).</li>
          <li><strong>Not stored:</strong> the full message, offer, link page or image you checked.</li>
          <li>Anyone who can use this browser profile could open its stored data. On a shared computer, delete your data when you finish.</li>
        </ul>
      </div>

      <div className={`${box} mt-4`}>
        <h2 className="font-semibold">Saving and retention</h2>
            <div className="mt-3 flex gap-3">
              <input id="save" type="checkbox" checked={prefs.saveReports} onChange={(e) => setPrefs({ ...prefs, saveReports: e.target.checked })} className="mt-1 h-4 w-4 accent-cyan-400" />
              <label htmlFor="save" className="text-sm">
                Save my check results to My Reports
                <span className="block text-xs text-slate-500">Turn this off and new results are shown but never stored.</span>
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
            <button type="button" onClick={savePrefs} className="mt-4 rounded-md bg-electric px-5 py-2 text-sm font-medium hover:bg-blue-500">Save settings</button>
      </div>

      <div className={`${box} mt-4`}>
        <h2 className="font-semibold">Your data</h2>
        <div className="mt-3 flex flex-wrap gap-3">
          <button type="button" onClick={doExport} className="rounded-md border border-white/20 px-4 py-2 text-sm hover:border-cyan-glow hover:text-cyan-glow">Download my data (JSON)</button>
          <button type="button" onClick={doDeleteReports} className="rounded-md border border-white/20 px-4 py-2 text-sm hover:border-red-400 hover:text-red-300">Delete all my reports</button>
          <button type="button" onClick={() => fileRef.current?.click()} className="rounded-md border border-white/20 px-4 py-2 text-sm hover:border-cyan-glow hover:text-cyan-glow">Restore from a file</button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            aria-label="Backup file"
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) void doImport(file)
            }}
          />
        </div>
        <p className="mt-3 text-xs text-slate-500">Moving to another device? Download your data here and restore it there.</p>
      </div>

      {user && (
        <form onSubmit={doDeleteAccount} className="mt-4 rounded-xl border border-red-500/40 bg-red-500/5 p-5">
          <h2 className="font-semibold text-red-200">Delete my account</h2>
          <p className="mb-3 mt-1 text-sm text-slate-300">This permanently removes your account and everything saved with it. Enter your password to confirm.</p>
          <div className="max-w-xs"><PasswordInput id="pw" label="Password" value={password} onChange={setPassword} autoComplete="current-password" /></div>
          <button type="submit" disabled={!password} className="mt-3 block rounded-md bg-red-600 px-5 py-2 text-sm font-medium hover:bg-red-700 disabled:opacity-40">Delete my account</button>
        </form>
      )}
    </section>
  )
}
