import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <section className="py-16">
      <h1 className="text-3xl font-bold">Page not found</h1>
      <Link to="/" className="mt-4 inline-block text-cyan-300 underline">Go home</Link>
    </section>
  )
}