export default function Emergency() {
  return (
    <section>
      <h1 className="text-3xl font-bold">Emergency Response</h1>
      <p className="mt-3 text-slate-300">If you think you were scammed, act quickly:</p>
      <ol className="mt-4 list-decimal pl-6 space-y-2 text-slate-300">
        <li>Contact your bank or payment provider immediately.</li>
        <li>In India, call the cybercrime helpline <strong>1930</strong>.</li>
        <li>
          Report at{' '}
          <a className="text-cyan-300 underline" href="https://cybercrime.gov.in/" target="_blank" rel="noreferrer">
            cybercrime.gov.in
          </a>
          .
        </li>
        <li>Keep screenshots, messages, and transaction details as evidence.</li>
      </ol>
      <p className="mt-4 text-sm text-slate-400">
        Recovery of money cannot be guaranteed, but fast reporting helps.
      </p>
    </section>
  )
}