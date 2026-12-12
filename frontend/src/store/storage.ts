import type { InputType, RiskLabel, Severity } from '../engine/types'

// All of the visitor's data lives in this browser's localStorage, under one key.

export type Preferences = { retentionDays: 7 | 30 | 90; saveReports: boolean }

export type StoredUser = {
  id: string
  displayName: string
  email: string
  createdAt: string
  password: SecretHash
  recovery: SecretHash
  failedLogins: number
  lockUntil: number
}

export type SecretHash = { salt: string; hash: string }

export type StoredFinding = { title: string; severity: Severity; evidence: string[]; advice: string }

export type StoredReport = {
  id: string
  owner: string
  inputType: InputType
  riskLabel: RiskLabel
  summary: string
  categories: string[]
  findings: StoredFinding[]
  engineVersion: string
  createdAt: string
  expiresAt: string
}

export type FeedbackRating = 'helpful' | 'too_cautious' | 'missed_something' | 'unclear'
export type StoredFeedback = { owner: string; reportId: string; rating: FeedbackRating; note: string; createdAt: string }

export type WatchType = 'url' | 'phone' | 'upi' | 'email'
export type WatchCategory = 'phishing_link' | 'fake_job' | 'impersonation' | 'scam_message' | 'scam_number' | 'payment_request'
export type WatchItem = {
  id: string
  owner: string
  type: WatchType
  category: WatchCategory
  value: string
  note: string
  createdAt: string
}

export type Data = {
  users: StoredUser[]
  reports: StoredReport[]
  feedback: StoredFeedback[]
  watchlist: WatchItem[]
  /** Settings and habit ticks by owner: a user id, or GUEST. */
  preferences: Record<string, Preferences>
  habits: Record<string, number[]>
}

/** Owner of everything saved while nobody is logged in. */
export const GUEST = 'guest'
export const DATA_KEY = 'cr_data'
export const SESSION_KEY = 'cr_session'
export const DEFAULT_PREFERENCES: Preferences = { retentionDays: 30, saveReports: true }

const empty = (): Data => ({ users: [], reports: [], feedback: [], watchlist: [], preferences: {}, habits: {} })

// Some browsers block storage (strict privacy modes). Checks must still work, so keep data in memory then.
const memory = new Map<string, string>()

export function readItem(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return memory.get(key) ?? null
  }
}

export function writeItem(key: string, value: string | null): void {
  let store: Pick<Storage, 'setItem' | 'removeItem'>
  try {
    store = localStorage
  } catch {
    if (value === null) memory.delete(key)
    else memory.set(key, value)
    return
  }
  if (value === null) {
    store.removeItem(key)
    return
  }
  try {
    store.setItem(key, value)
  } catch {
    throw new Error('Your browser storage is full or blocked, so this could not be saved.')
  }
}

/** Reads everything, and drops results that have passed their expiry date. */
export function readData(): Data {
  let data = empty()
  try {
    const raw = readItem(DATA_KEY)
    if (raw) data = { ...data, ...(JSON.parse(raw) as Partial<Data>) }
  } catch {
    // Damaged data: start again rather than break every page.
  }
  const now = new Date().toISOString()
  const live = data.reports.filter((r) => r.expiresAt > now)
  if (live.length !== data.reports.length) {
    const ids = new Set(live.map((r) => r.id))
    data.reports = live
    data.feedback = data.feedback.filter((f) => ids.has(f.reportId))
    writeItem(DATA_KEY, JSON.stringify(data))
  }
  return data
}

/** Read, change and write in one step. If `change` throws, nothing is saved. */
export function updateData<T>(change: (data: Data) => T): T {
  const data = readData()
  const result = change(data)
  writeItem(DATA_KEY, JSON.stringify(data))
  return result
}
