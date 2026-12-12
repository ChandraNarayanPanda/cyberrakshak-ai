import { useState } from 'react'

type Props = {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  autoComplete: 'current-password' | 'new-password'
}

export default function PasswordInput({ id, label, value, onChange, autoComplete }: Props) {
  const [shown, setShown] = useState(false)
  return (
    <div>
      <label htmlFor={id} className="block text-sm text-slate-300">{label}</label>
      <div className="relative mt-1">
        <input
          id={id}
          type={shown ? 'text' : 'password'}
          required
          maxLength={128}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-md border border-slate-700 bg-navy-950 p-2.5 pr-16 focus:border-cyan-400 focus:outline-none"
        />
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-label={shown ? 'Hide password' : 'Show password'}
          className="absolute inset-y-0 right-0 px-3 text-xs text-slate-400 hover:text-white"
        >
          {shown ? 'Hide' : 'Show'}
        </button>
      </div>
    </div>
  )
}
