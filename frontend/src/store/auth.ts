import { passwordProblem } from './password'
import { GUEST, readData, readItem, SESSION_KEY, updateData, writeItem, type SecretHash, type StoredUser } from './storage'

export type User = { id: string; displayName: string; email: string; createdAt: string }

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/
const PBKDF2_ROUNDS = 310_000
const SESSION_MS = 7 * 24 * 60 * 60 * 1000
const MAX_FAILS = 8
const LOCK_MS = 15 * 60 * 1000
const LOGIN_FAILED = 'Incorrect email or password. After several wrong attempts, the account is locked for 15 minutes.'

const toHex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
const fromHex = (hex: string) => Uint8Array.from(hex.match(/../g) ?? [], (h) => parseInt(h, 16))
const normalizeEmail = (email: string) => email.trim().toLowerCase()

async function derive(secret: string, salt: Uint8Array<ArrayBuffer>): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: PBKDF2_ROUNDS }, key, 256)
  return toHex(new Uint8Array(bits))
}

async function hashSecret(secret: string): Promise<SecretHash> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  return { salt: toHex(salt), hash: await derive(secret, salt) }
}

const matches = async (secret: string, stored: SecretHash) => (await derive(secret, fromHex(stored.salt))) === stored.hash

// 32 characters (5 bits each, 100 bits in total). No I, L, O or U, so the code is easy to copy by hand.
const CODE_LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
function newRecoveryCode(): string {
  const letters = Array.from(crypto.getRandomValues(new Uint8Array(20)), (b) => CODE_LETTERS[b % 32])
  return letters.join('').replace(/(.{5})(?=.)/g, '$1-')
}
const normalizeCode = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, '')

const publicUser = (u: StoredUser): User => ({ id: u.id, displayName: u.displayName, email: u.email, createdAt: u.createdAt })

const startSession = (userId: string) => writeItem(SESSION_KEY, JSON.stringify({ userId, until: Date.now() + SESSION_MS }))

export function logout(): void {
  writeItem(SESSION_KEY, null)
}

export function currentUser(): User | null {
  try {
    const session = JSON.parse(readItem(SESSION_KEY) ?? 'null') as { userId: string; until: number } | null
    if (!session || session.until < Date.now()) return null
    const user = readData().users.find((u) => u.id === session.userId)
    return user ? publicUser(user) : null
  } catch {
    return null
  }
}

/** Who new results and watchlist items belong to. */
export const currentOwner = () => currentUser()?.id ?? GUEST

function requireUser(): User {
  const user = currentUser()
  if (!user) throw new Error('Please log in to continue.')
  return user
}

const findUser = (id: string) => {
  const user = readData().users.find((u) => u.id === id)
  if (!user) throw new Error('Please log in to continue.')
  return user
}

function changeUser(id: string, changes: Partial<StoredUser>): void {
  updateData((d) => {
    const user = d.users.find((u) => u.id === id)
    if (user) Object.assign(user, changes)
  })
}

/** Creates the account, logs in, and moves this browser's guest history into it. */
export async function register(displayName: string, email: string, password: string): Promise<{ user: User; recoveryCode: string }> {
  const name = displayName.trim()
  const address = normalizeEmail(email)
  if (name.length < 1 || name.length > 60) throw new Error('Please enter a name (up to 60 characters).')
  if (address.length > 254 || !EMAIL.test(address)) throw new Error('Please enter a valid email address.')
  const problem = passwordProblem(password, address)
  if (problem) throw new Error(problem)

  const recoveryCode = newRecoveryCode()
  const user: StoredUser = {
    id: crypto.randomUUID(),
    displayName: name,
    email: address,
    createdAt: new Date().toISOString(),
    password: await hashSecret(password),
    recovery: await hashSecret(normalizeCode(recoveryCode)),
    failedLogins: 0,
    lockUntil: 0,
  }
  updateData((d) => {
    if (d.users.some((u) => u.email === address)) throw new Error('An account with this email already exists.')
    d.users.push(user)
    for (const row of [...d.reports, ...d.feedback, ...d.watchlist]) if (row.owner === GUEST) row.owner = user.id
    for (const byOwner of [d.preferences, d.habits] as Record<string, unknown>[]) {
      if (byOwner[GUEST]) byOwner[user.id] = byOwner[GUEST]
      delete byOwner[GUEST]
    }
  })
  startSession(user.id)
  return { user: publicUser(user), recoveryCode }
}

// Checks a password or recovery code, and counts wrong tries: 8 in a row lock the account for 15 minutes.
async function checkSecret(email: string, secret: string, kind: 'password' | 'recovery', failure: string): Promise<StoredUser> {
  const user = readData().users.find((u) => u.email === normalizeEmail(email))
  if (!user) {
    await hashSecret(secret) // takes as long as a real check
    throw new Error(failure)
  }
  if (user.lockUntil > Date.now() || !(await matches(secret, user[kind]))) {
    if (user.lockUntil <= Date.now()) {
      const fails = user.failedLogins + 1
      changeUser(user.id, fails >= MAX_FAILS ? { failedLogins: 0, lockUntil: Date.now() + LOCK_MS } : { failedLogins: fails })
    }
    throw new Error(failure)
  }
  changeUser(user.id, { failedLogins: 0, lockUntil: 0 })
  return user
}

export async function login(email: string, password: string): Promise<User> {
  const user = await checkSecret(email, password, 'password', LOGIN_FAILED)
  startSession(user.id)
  return publicUser(user)
}

async function setPassword(user: StoredUser, next: string): Promise<void> {
  const problem = passwordProblem(next, user.email)
  if (problem) throw new Error(problem)
  changeUser(user.id, { password: await hashSecret(next) })
}

/** "Forgot password": the recovery code proves who you are. It works once, and a new one is returned. */
export async function resetPassword(email: string, code: string, next: string): Promise<{ recoveryCode: string }> {
  const problem = passwordProblem(next, normalizeEmail(email))
  if (problem) throw new Error(problem)
  const user = await checkSecret(email, normalizeCode(code), 'recovery', 'That email and recovery code do not match an account in this browser.')
  await setPassword(user, next)
  const recoveryCode = newRecoveryCode()
  changeUser(user.id, { recovery: await hashSecret(normalizeCode(recoveryCode)) })
  return { recoveryCode }
}

async function confirmPassword(password: string, failure: string): Promise<StoredUser> {
  const user = findUser(requireUser().id)
  if (!(await matches(password, user.password))) throw new Error(failure)
  return user
}

export async function changePassword(current: string, next: string): Promise<void> {
  const user = await confirmPassword(current, 'Your current password is not correct.')
  if (next === current) throw new Error('Please choose a new password that is different from the old one.')
  await setPassword(user, next)
}

export async function renewRecoveryCode(password: string): Promise<{ recoveryCode: string }> {
  const user = await confirmPassword(password, 'That password is not correct.')
  const recoveryCode = newRecoveryCode()
  changeUser(user.id, { recovery: await hashSecret(normalizeCode(recoveryCode)) })
  return { recoveryCode }
}

/** Removes the account and everything that belongs to it. */
export async function deleteAccount(password: string): Promise<void> {
  const { id } = await confirmPassword(password, 'Incorrect password.')
  updateData((d) => {
    d.users = d.users.filter((u) => u.id !== id)
    d.reports = d.reports.filter((r) => r.owner !== id)
    d.feedback = d.feedback.filter((r) => r.owner !== id)
    d.watchlist = d.watchlist.filter((r) => r.owner !== id)
    delete d.preferences[id]
    delete d.habits[id]
  })
  logout()
}
