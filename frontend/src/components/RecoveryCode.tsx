import { useState } from 'react'

export default function RecoveryCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
    } catch {
      setCopied(false) // the code is on screen, so it can still be written down
    }
  }

  return (
    <div className="rounded-xl border border-cyan-glow/40 bg-cyan-glow/5 p-5">
      <h2 className="font-semibold">Save your recovery code</h2>
      <p className="mt-1 text-sm text-slate-300">
        It is the only way back in if you forget your password. Keep it somewhere safe. We show it only once.
      </p>
      <p className="mt-4 select-all rounded-md bg-navy-950 p-3 text-center font-mono text-lg tracking-wider text-cyan-200">{code}</p>
      <button type="button" onClick={() => void copy()} className="mt-3 rounded-md border border-white/20 px-4 py-2 text-sm hover:border-cyan-glow hover:text-cyan-glow">
        {copied ? 'Copied ✓' : 'Copy code'}
      </button>
    </div>
  )
}
