import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { GUIDES } from '../awareness/content'
import { QUESTIONS, type Question } from '../awareness/quiz'

function shuffle<T>(items: T[]): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function buildDeck(guide: string | null): Question[] {
  const topic = guide ? QUESTIONS.filter((q) => q.guide === guide) : []
  return topic.length > 0 ? shuffle(topic) : shuffle(QUESTIONS).slice(0, 8)
}

export default function Quiz() {
  const [params] = useSearchParams()
  const guideSlug = params.get('guide')
  const guide = GUIDES.find((g) => g.slug === guideSlug)

  const [deck, setDeck] = useState<Question[] | null>(null)
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [missed, setMissed] = useState<Question[]>([])

  function start() {
    setDeck(buildDeck(guide ? guide.slug : null))
    setIndex(0)
    setPicked(null)
    setScore(0)
    setMissed([])
  }

  if (!deck) {
    return (
      <section className="mx-auto max-w-2xl px-6 py-12">
        <p className="text-sm text-cyan-glow">🧠 Safety quiz</p>
        <h1 className="mt-1 text-3xl font-extrabold">{guide ? `Quick quiz: ${guide.title}` : 'How scam-smart are you?'}</h1>
        <p className="mt-3 text-slate-300">
          {guide ? 'A few questions on this topic.' : '8 random questions.'} You see the right answer and a short explanation after each one. Nothing is saved or sent anywhere.
        </p>
        <button type="button" onClick={start} className="mt-6 rounded-lg bg-electric px-6 py-3 font-semibold hover:bg-blue-500">Start the quiz</button>
        <p className="mt-4"><Link to="/awareness" className="text-sm text-cyan-glow underline">← Back to the guides</Link></p>
      </section>
    )
  }

  const finished = index >= deck.length

  if (finished) {
    const pct = Math.round((score / deck.length) * 100)
    const message =
      pct >= 80 ? 'Great awareness! Keep sharing what you know.' : pct >= 50 ? 'A good start. Read the guides below to close the gaps.' : 'Thanks for trying. These guides will help you spot the tricks.'
    const links = Array.from(new Set(missed.map((q) => q.guide).filter((s): s is string => !!s)))
      .map((s) => GUIDES.find((g) => g.slug === s))
      .filter((g): g is NonNullable<typeof g> => !!g)

    return (
      <section className="mx-auto max-w-2xl px-6 py-12">
        <h1 className="text-3xl font-extrabold">Your result</h1>
        <p className="mt-3 text-5xl font-extrabold text-gradient">{score} / {deck.length}</p>
        <p className="mt-3 text-slate-300">{message}</p>

        {links.length > 0 && (
          <div className="mt-6 rounded-xl border border-white/10 bg-navy-900/70 p-5">
            <h2 className="font-semibold">Read these guides</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              {links.map((g) => (
                <li key={g.slug}><Link to={`/awareness/${g.slug}`} className="text-cyan-glow underline">{g.title}</Link></li>
              ))}
            </ul>
          </div>
        )}
        {missed.some((q) => !q.guide) && (
          <p className="mt-4 text-sm text-slate-300">If you ever pay a scammer, act fast: call your bank and 1930. <Link to="/emergency" className="text-cyan-glow underline">Open the Emergency page</Link>.</p>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={start} className="rounded-lg bg-electric px-5 py-2.5 font-medium hover:bg-blue-500">Try again</button>
          <Link to="/awareness" className="rounded-lg border border-white/20 px-5 py-2.5 hover:border-cyan-glow hover:text-cyan-glow">All guides</Link>
        </div>
      </section>
    )
  }

  const q = deck[index]
  const answered = picked !== null

  function choose(i: number) {
    if (answered) return
    setPicked(i)
    if (i === q.correct) setScore((s) => s + 1)
    else setMissed((m) => [...m, q])
  }

  function next() {
    setPicked(null)
    setIndex((i) => i + 1)
  }

  return (
    <section className="mx-auto max-w-2xl px-6 py-12">
      <p className="text-sm text-slate-400">Question {index + 1} of {deck.length}</p>
      <div className="mt-2 h-1.5 rounded bg-white/10" role="presentation">
        <div className="h-1.5 rounded bg-gradient-to-r from-cyan-glow to-electric" style={{ width: `${(index / deck.length) * 100}%` }} />
      </div>

      <h1 id="q-text" className="mt-6 text-xl font-semibold">{q.question}</h1>

      <div role="group" aria-labelledby="q-text" className="mt-4 space-y-2">
        {q.options.map((opt, i) => {
          const isCorrect = i === q.correct
          const isPicked = i === picked
          let style = 'border-white/15 hover:border-cyan-glow/60'
          if (answered && isCorrect) style = 'border-emerald-400 bg-emerald-500/10'
          else if (answered && isPicked) style = 'border-red-400 bg-red-500/10'
          else if (answered) style = 'border-white/10 opacity-60'
          return (
            <button key={i} type="button" onClick={() => choose(i)} disabled={answered} className={`block w-full rounded-lg border p-3 text-left text-sm transition ${style}`}>
              <span className="mr-2 text-slate-400">{String.fromCharCode(65 + i)}.</span>{opt}
              {answered && isCorrect && <span className="ml-2 text-emerald-300">✔ Correct</span>}
              {answered && isPicked && !isCorrect && <span className="ml-2 text-red-300">✖ Not quite</span>}
            </button>
          )
        })}
      </div>

      <div aria-live="polite">
        {answered && (
          <div className="mt-4 rounded-xl border border-white/10 bg-navy-900/70 p-4 text-sm text-slate-200">
            <p>{q.explanation}</p>
            {q.guide && (
              <p className="mt-2"><Link to={`/awareness/${q.guide}`} className="text-cyan-glow underline">Read the guide</Link></p>
            )}
          </div>
        )}
      </div>

      {answered && (
        <button type="button" onClick={next} className="mt-4 rounded-lg bg-electric px-5 py-2.5 font-medium hover:bg-blue-500">
          {index + 1 === deck.length ? 'See my result' : 'Next question'}
        </button>
      )}
    </section>
  )
}
