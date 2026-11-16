import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { getMe, loginUser, logoutUser, registerUser, type User } from '../services/api'

type AuthState = {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (displayName: string, email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  refresh: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getMe()
      .then((r) => setUser(r.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [])

  const refresh = useCallback(async () => {
    try {
      setUser((await getMe()).user)
    } catch {
      /* keep what we have */
    }
  }, [])

  const value: AuthState = {
    user,
    loading,
    login: async (email, password) => setUser((await loginUser(email, password)).user),
    register: async (name, email, password) => setUser((await registerUser(name, email, password)).user),
    logout: async () => {
      await logoutUser()
      setUser(null)
    },
    refresh,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
