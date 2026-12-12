import type { EngineResult, InputType, RiskLabel } from '../engine/types'
import { currentOwner } from './auth'
import {
  DEFAULT_PREFERENCES, readData, updateData,
  type FeedbackRating, type Preferences, type StoredReport, type WatchItem,
} from './storage'

const DAY = 24 * 60 * 60 * 1000
const MAX_REPORTS = 500 // per owner, so storage cannot fill up

export const getPreferences = (): Preferences => readData().preferences[currentOwner()] ?? DEFAULT_PREFERENCES

export function savePreferences(next: Preferences): void {
  const owner = currentOwner()
  updateData((d) => {
    d.preferences[owner] = next
  })
}

export const getHabits = (): number[] => readData().habits[currentOwner()] ?? []

export function saveHabits(done: number[]): void {
  const owner = currentOwner()
  updateData((d) => {
    d.habits[owner] = done
  })
}

/** Saves a short summary of a result (never the checked message or image). Returns its id, or null if not saved. */
export function saveResult(result: EngineResult): string | null {
  const { saveReports, retentionDays } = getPreferences()
  if (!saveReports) return null
  const owner = currentOwner()
  const report: StoredReport = {
    id: crypto.randomUUID(),
    owner,
    inputType: result.analysis_type,
    riskLabel: result.risk_label,
    summary: result.summary,
    categories: result.categories,
    findings: result.findings.map(({ title, severity, evidence, advice }) => ({ title, severity, evidence, advice })),
    engineVersion: result.engine_version,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + retentionDays * DAY).toISOString(),
  }
  try {
    updateData((d) => {
      const mine = d.reports.filter((r) => r.owner === owner).slice(0, MAX_REPORTS - 1)
      d.reports = [report, ...mine, ...d.reports.filter((r) => r.owner !== owner)]
    })
    return report.id
  } catch {
    return null // storage full: the result is still shown, just not saved
  }
}

/** Newest first. */
export const listReports = (): StoredReport[] => {
  const owner = currentOwner()
  return readData().reports.filter((r) => r.owner === owner).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function deleteReport(id: string): void {
  const owner = currentOwner()
  updateData((d) => {
    d.reports = d.reports.filter((r) => !(r.id === id && r.owner === owner))
    d.feedback = d.feedback.filter((f) => f.reportId !== id)
  })
}

export function deleteAllReports(): number {
  const owner = currentOwner()
  return updateData((d) => {
    const before = d.reports.length
    d.reports = d.reports.filter((r) => r.owner !== owner)
    d.feedback = d.feedback.filter((f) => f.owner !== owner)
    return before - d.reports.length
  })
}

export function saveFeedback(reportId: string, rating: FeedbackRating, note: string): void {
  const owner = currentOwner()
  // Hide long digit strings (phone, card or Aadhaar numbers) in case someone types them.
  const clean = note.trim().slice(0, 500).replace(/\d{6,}/g, '******')
  updateData((d) => {
    d.feedback = [...d.feedback.filter((f) => f.reportId !== reportId), { owner, reportId, rating, note: clean, createdAt: new Date().toISOString() }]
  })
}

export type Summary = {
  total: number
  last7Days: number
  byRisk: Partial<Record<RiskLabel, number>>
  byType: Partial<Record<InputType, number>>
  byCategory: { name: string; count: number }[]
  daily: { date: string; count: number }[]
  recent: StoredReport[]
}

const indiaDay = (date: Date | number) => new Date(date).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })

function countBy<K extends string>(values: K[]): Partial<Record<K, number>> {
  const counts: Partial<Record<K, number>> = {}
  for (const v of values) counts[v] = (counts[v] ?? 0) + 1
  return counts
}

export function getSummary(): Summary {
  const reports = listReports()
  const weekAgo = new Date(Date.now() - 7 * DAY).toISOString()
  const perDay = countBy(reports.map((r) => indiaDay(new Date(r.createdAt))))
  const days = Array.from({ length: 14 }, (_, i) => indiaDay(Date.now() - (13 - i) * DAY))
  return {
    total: reports.length,
    last7Days: reports.filter((r) => r.createdAt >= weekAgo).length,
    byRisk: countBy(reports.map((r) => r.riskLabel)),
    byType: countBy(reports.map((r) => r.inputType)),
    byCategory: Object.entries(countBy(reports.flatMap((r) => r.categories)))
      .map(([name, count]) => ({ name, count: count ?? 0 }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, 6),
    daily: days.map((date) => ({ date, count: perDay[date] ?? 0 })),
    recent: reports.slice(0, 5),
  }
}

type Backup = { app: 'cyberrakshak'; exportedAt: string; preferences: Preferences; reports: StoredReport[]; watchlist: WatchItem[] }

export function exportData(): Backup {
  const owner = currentOwner()
  return {
    app: 'cyberrakshak',
    exportedAt: new Date().toISOString(),
    preferences: getPreferences(),
    reports: listReports(),
    watchlist: readData().watchlist.filter((w) => w.owner === owner),
  }
}

const isText = (v: unknown): v is string => typeof v === 'string'
const isTexts = (v: unknown): v is string[] => Array.isArray(v) && v.every(isText)
const LABELS = ['high_concern', 'caution', 'no_significant_indicators', 'unable_to_determine']
const TYPES = ['text', 'url', 'job', 'qr', 'screenshot']

// A backup file is untrusted input: keep only rows with exactly the shape the pages expect.
function validReport(r: StoredReport): boolean {
  return (
    [r?.id, r?.summary, r?.createdAt, r?.expiresAt, r?.engineVersion].every(isText) &&
    !Number.isNaN(Date.parse(r.createdAt)) && !Number.isNaN(Date.parse(r.expiresAt)) &&
    LABELS.includes(r.riskLabel) && TYPES.includes(r.inputType) && isTexts(r.categories) &&
    Array.isArray(r.findings) &&
    r.findings.every((f) => isText(f?.title) && isText(f.advice) && isTexts(f.evidence) && ['high', 'medium', 'low'].includes(f.severity))
  )
}
const validWatchItem = (w: WatchItem) =>
  [w?.id, w?.value, w?.note, w?.createdAt, w?.category].every(isText) && !Number.isNaN(Date.parse(w.createdAt)) &&
  ['url', 'phone', 'upi', 'email'].includes(w.type)

/** Adds the results and watchlist from a downloaded backup file. Returns how many rows were added. */
export function importData(json: string): number {
  let backup: Partial<Backup>
  try {
    backup = JSON.parse(json) as Partial<Backup>
  } catch {
    throw new Error('That file is not a CyberRakshak AI backup.')
  }
  if (backup?.app !== 'cyberrakshak') throw new Error('That file is not a CyberRakshak AI backup.')
  const reports = (Array.isArray(backup.reports) ? backup.reports : []).filter(validReport)
  const watchlist = (Array.isArray(backup.watchlist) ? backup.watchlist : []).filter(validWatchItem)
  const owner = currentOwner()
  return updateData((d) => {
    const known = new Set([...d.reports, ...d.watchlist].map((r) => r.id))
    const newReports = reports.filter((r) => !known.has(r.id)).slice(0, MAX_REPORTS).map((r) => ({ ...r, owner }))
    const newItems = watchlist.filter((w) => !known.has(w.id)).slice(0, MAX_REPORTS).map((w) => ({ ...w, owner }))
    d.reports.push(...newReports)
    d.watchlist.push(...newItems)
    return newReports.length + newItems.length
  })
}

