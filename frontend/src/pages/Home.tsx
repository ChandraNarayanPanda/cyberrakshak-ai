import { Link } from 'react-router-dom'
import BackendStatus from '../components/BackendStatus'

export default function Home() {
  return (
    <section className="py-16">
      <h1 className="text-4xl font-bold">Your Guardian in the Digital World.</h1>
      <p className="mt-4 max-w-2xl text-slate-300">
        CyberRakshak AI helps you spot scams, phishing links, and fake job
        offers, and shows the evidence behind every warning.
      </p>
      <div className="mt-6 flex gap-3">
        <Link to="/analyze" className="rounded-md bg-blue-600 px-5 py-2.5 font-medium hover:bg-blue-500">
          Analyze Suspicious Content
        </Link>
        <Link to="/emergency" className="rounded-md border border-slate-600 px-5 py-2.5 hover:border-slate-400">
          I think I was scammed
        </Link>
      </div>
      <div className="mt-10"><BackendStatus /></div>
    </section>
  )
}