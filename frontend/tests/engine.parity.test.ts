// The engine was first written in Python. golden.json holds that engine's answers for about 250
// inputs (see git history, ai-service/). With the same core rules, this engine must give the same answers.
import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { analyzeJob } from '../src/engine/job'
import { analyzeQrPayloads } from '../src/engine/qr'
import { redact } from '../src/engine/redact'
import { TEXT_RULES } from '../src/engine/rules'
import { analyzeText } from '../src/engine/text'
import type { JobInput } from '../src/engine/types'
import { analyzeUrl } from '../src/engine/url'

type Case<T> = { in: T; out: Record<string, unknown> }
const golden = JSON.parse(readFileSync(new URL('./fixtures/golden.json', import.meta.url), 'utf8')) as {
  text: Case<string>[]
  url: Case<string>[]
  job: Case<JobInput>[]
  qr: (Case<string[]> & { receive: boolean })[]
  redact: { in: string; out: string }[]
}

// Version numbers and timestamps are expected to differ.
const comparable = (r: object) => ({ ...r, engine_version: undefined, analyzed_at: undefined })
const short = (v: unknown) => JSON.stringify(v).slice(0, 70)

for (const c of golden.text) test(`text ${short(c.in)}`, () => expect(comparable(analyzeText(c.in, TEXT_RULES))).toEqual(comparable(c.out)))
for (const c of golden.url) test(`url ${short(c.in)}`, () => expect(comparable(analyzeUrl(c.in))).toEqual(comparable(c.out)))
for (const c of golden.job) test(`job ${short(c.in)}`, () => expect(comparable(analyzeJob(c.in, TEXT_RULES))).toEqual(comparable(c.out)))
for (const c of golden.qr) {
  test(`qr ${c.receive} ${short(c.in)}`, () => expect(comparable(analyzeQrPayloads(c.in, c.receive, TEXT_RULES))).toEqual(comparable(c.out)))
}
for (const c of golden.redact) test(`redact ${short(c.in)}`, () => expect(redact(c.in)).toBe(c.out))
