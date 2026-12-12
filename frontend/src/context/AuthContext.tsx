import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import * as auth from '../store/auth'
import { DATA_KEY, SESSION_KEY } from '../store/storage'

type AuthState = {
  user: auth.User | null
  login: (email: string, password: string) => Promise<void>
  /** Returns the recovery code, which is shown once. */
  register: (displayName: string, email: string, password: string) => Promise<string>
  logout: () => void
  deleteAccount: (password: string) => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState(auth.currentUser)

  // Logging in or out in one tab updates the others.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === SESSION_KEY || e.key === DATA_KEY || e.key === null) setUser(auth.currentUser())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const value: AuthState = {
    user,
    login: async (email, password) => setUser(await auth.login(email, password)),
    register: async (name, email, password) => {
      const r = await auth.register(name, email, password)
      setUser(r.user)
      return r.recoveryCode
    },
    logout: () => {
      auth.logout()
      setUser(null)
    },
    deleteAccount: async (password) => {
      await auth.deleteAccount(password)
      setUser(null)
    },
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
