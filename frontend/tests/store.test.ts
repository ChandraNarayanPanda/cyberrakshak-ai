import { beforeEach, describe, expect, test, vi } from 'vitest'
import { describeIndicator, normalizeIndicator } from '../src/engine/indicator'
import { analyzeText, analyzeUrl } from '../src/services/api'
import * as auth from '../src/store/auth'
import * as reports from '../src/store/reports'
import { DATA_KEY, readData } from '../src/store/storage'
import { addToWatchlist, findInWatchlist, listWatchlist } from '../src/store/watchlist'

const store = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
})

const PASSWORD = 'correct horse battery'
const SCAM = 'Your KYC is pending and your account will be blocked today. Share the OTP 482913 now.'

beforeEach(() => {
  store.clear()
  vi.useRealTimers()
})

describe('accounts', () => {
  test('sign up logs in, keeps guest history, and never stores the password or recovery code', async () => {
    analyzeText(SCAM)
    const { user, recoveryCode } = await auth.register('Asha', ' Asha@Test.dev ', PASSWORD)
    expect(user.email).toBe('asha@test.dev')
    expect(auth.currentUser()?.id).toBe(user.id)
    expect(reports.listReports()).toHaveLength(1)
    const raw = store.get(DATA_KEY)!
    expect(raw).not.toContain(PASSWORD)
    expect(raw).not.toContain(recoveryCode.replaceAll('-', ''))
    await expect(auth.register('B', 'asha@test.dev', PASSWORD)).rejects.toThrow('already exists')
  })

  test('each account sees only its own history', async () => {
    await auth.register('Asha', 'asha@test.dev', PASSWORD)
    analyzeText(SCAM)
    auth.logout()
    expect(auth.currentUser()).toBeNull()
    expect(reports.listReports()).toHaveLength(0)
    await auth.register('Ravi', 'ravi@test.dev', PASSWORD)
    expect(reports.listReports()).toHaveLength(0)
    await auth.login('asha@test.dev', PASSWORD)
    expect(reports.listReports()).toHaveLength(1)
  })

  test('8 wrong passwords lock the account for 15 minutes', async () => {
    await auth.register('Asha', 'asha@test.dev', PASSWORD)
    auth.logout()
    for (let i = 0; i < 8; i++) await expect(auth.login('asha@test.dev', 'wrong password')).rejects.toThrow('Incorrect')
    await expect(auth.login('asha@test.dev', PASSWORD)).rejects.toThrow('Incorrect')
    vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + 16 * 60_000 })
    await expect(auth.login('asha@test.dev', PASSWORD)).resolves.toMatchObject({ displayName: 'Asha' })
  })

  test('a recovery code sets a new password, once', async () => {
    const { recoveryCode } = await auth.register('Asha', 'asha@test.dev', PASSWORD)
    auth.logout()
    await expect(auth.resetPassword('asha@test.dev', 'AAAAA-AAAAA', 'another good phrase')).rejects.toThrow('do not match')
    await auth.resetPassword('asha@test.dev', recoveryCode.toLowerCase(), 'another good phrase')
    await expect(auth.login('asha@test.dev', PASSWORD)).rejects.toThrow()
    await auth.login('asha@test.dev', 'another good phrase')
    await expect(auth.resetPassword('asha@test.dev', recoveryCode, 'a third good phrase')).rejects.toThrow('do not match')
  })

  test('weak passwords are refused, and a password change needs the current one', async () => {
    await expect(auth.register('A', 'asha@test.dev', 'password123')).rejects.toThrow('too common')
    await expect(auth.register('A', 'asha@test.dev', 'asha-2026-x')).rejects.toThrow('email address')
    await auth.register('A', 'asha@test.dev', PASSWORD)
    await expect(auth.changePassword('nope', 'another good phrase')).rejects.toThrow('not correct')
    await auth.changePassword(PASSWORD, 'another good phrase')
  })

  test('deleting an account removes everything it saved', async () => {
    await auth.register('Asha', 'asha@test.dev', PASSWORD)
    analyzeText(SCAM)
    addToWatchlist({ type: 'phone', category: 'scam_number', value: '9876543210', note: '' })
    await expect(auth.deleteAccount('wrong')).rejects.toThrow('Incorrect')
    await auth.deleteAccount(PASSWORD)
    expect(readData()).toMatchObject({ users: [], reports: [], watchlist: [], preferences: {} })
    expect(auth.currentUser()).toBeNull()
  })
})

describe('reports', () => {
  test('a saved report holds a summary, never the message or long numbers', () => {
    const result = analyzeText(SCAM)
    expect(result.saved).toBe(true)
    const raw = store.get(DATA_KEY)!
    expect(raw).not.toContain('482913')
    expect(raw).not.toContain('pending and your account')
    expect(reports.getSummary()).toMatchObject({ total: 1, last7Days: 1, byRisk: { high_concern: 1 }, byType: { text: 1 } })
    expect(reports.getSummary().daily.at(-1)?.count).toBe(1)
  })

  test('saving can be turned off, and reports expire after the chosen time', () => {
    reports.savePreferences({ saveReports: false, retentionDays: 7 })
    expect(analyzeText(SCAM)).toMatchObject({ saved: false, id: null })
    reports.savePreferences({ saveReports: true, retentionDays: 7 })
    const { id } = analyzeUrl('https://bit.ly/x')
    reports.saveFeedback(id!, 'helpful', 'call 9876543210')
    expect(readData().feedback[0].note).toBe('call ******')
    vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + 8 * 86_400_000 })
    expect(reports.listReports()).toHaveLength(0)
    expect(readData().feedback).toHaveLength(0)
  })

  test('a backup restores on another device; damaged rows and other files are refused', () => {
    analyzeText(SCAM)
    addToWatchlist({ type: 'upi', category: 'payment_request', value: 'refund.help@ybl', note: 'x' })
    const backup = reports.exportData()
    store.clear()
    const bad = { ...backup.reports[0], id: 'bad', findings: 'nope' }
    expect(reports.importData(JSON.stringify({ ...backup, reports: [...backup.reports, bad, null] }))).toBe(2)
    expect(reports.importData(JSON.stringify(backup))).toBe(0)
    expect(() => reports.importData('{"a":1}')).toThrow('not a CyberRakshak')
    expect(() => reports.importData('hello')).toThrow('not a CyberRakshak')
  })

  test('damaged storage does not break the site', () => {
    store.set(DATA_KEY, '{oops')
    expect(reports.listReports()).toEqual([])
    expect(analyzeText(SCAM).saved).toBe(true)
  })

  test('a result is still shown when storage is full', () => {
    const setItem = vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })
    expect(analyzeText(SCAM)).toMatchObject({ risk_label: 'high_concern', saved: false })
    setItem.mockRestore()
  })
})

describe('Scam Watch', () => {
  test('different ways to write the same thing match', () => {
    expect(normalizeIndicator('phone', '+91 98765-43210')).toBe('9876543210')
    expect(normalizeIndicator('phone', '098765 43210')).toBe('9876543210')
    expect(normalizeIndicator('url', 'https://www.Evil.example/a/?token=1#x')).toBe('evil.example/a')
    expect(normalizeIndicator('url', 'hello')).toBeNull()
    expect(normalizeIndicator('upi', 'Refund.Help@YBL')).toBe('refund.help@ybl')
    expect(normalizeIndicator('email', 'nope')).toBeNull()
  })

  test('a watched website matches all of its pages', () => {
    addToWatchlist({ type: 'url', category: 'phishing_link', value: 'evil.example', note: '' })
    expect(findInWatchlist('url', 'http://evil.example/login?x=1')).not.toBeNull()
    expect(findInWatchlist('url', 'http://good.example/login')).toBeNull()
    expect(() => addToWatchlist({ type: 'url', category: 'phishing_link', value: 'https://EVIL.example/', note: '' })).toThrow('already')
    expect(listWatchlist()).toHaveLength(1)
  })

  test('hints', () => {
    const warns = (...args: Parameters<typeof describeIndicator>) => describeIndicator(...args)?.some((n) => n.level === 'warning')
    expect(warns('phone', '+92 300 1234567')).toBe(true)
    expect(warns('phone', '9876543210')).toBe(false)
    expect(warns('upi', 'kyc.support@ybl')).toBe(true)
    expect(warns('upi', 'ramesh@oksbi')).toBe(false)
    expect(warns('email', 'sbi.helpdesk@gmail.com')).toBe(true)
    expect(warns('email', 'hr@paypa1-careers.top')).toBe(true)
    expect(warns('url', 'https://sbi-kyc-update.top/login')).toBe(true)
    expect(describeIndicator('phone', 'abc')).toBeNull()
  })
})
