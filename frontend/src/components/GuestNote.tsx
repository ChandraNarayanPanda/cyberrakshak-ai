import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function GuestNote() {
  const { user } = useAuth()
  if (user) return null
  return (
    <p className="mt-4 rounded-xl border border-cyan-glow/30 bg-cyan-glow/5 p-4 text-sm text-slate-200">
      You are using CyberRakshak AI as a guest. <Link to="/register" className="text-cyan-glow underline">Create an account</Link> to keep this history behind a password.
    </p>
  )
}
