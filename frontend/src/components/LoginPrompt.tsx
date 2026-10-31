import { Link } from 'react-router-dom'

export default function LoginPrompt({ title }: { title: string }) {
  return (
    <section className="mx-auto max-w-4xl px-6 py-14">
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="mt-3 text-slate-300">Log in to see this page. It only shows your own data.</p>
      <div className="mt-5 flex gap-3">
        <Link to="/login" className="rounded-md bg-electric px-5 py-2.5 font-medium hover:bg-blue-500">Log in</Link>
        <Link to="/register" className="rounded-md border border-white/20 px-5 py-2.5 hover:border-cyan-glow">Create account</Link>
      </div>
    </section>
  )
}
