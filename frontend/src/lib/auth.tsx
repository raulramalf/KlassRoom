import { clearBlobCache } from './blob'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, setUnauthorizedHandler, tokenStore, type AuthResponse, type Role, type User } from './api'

interface AuthState {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string, role: Role) => Promise<void>
  logout: () => void
  setSession: (r: AuthResponse) => void
}

const Ctx = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(() => tokenStore.get() !== null)

  const logout = useCallback(() => { tokenStore.clear(); clearBlobCache(); setUser(null) }, [])

  useEffect(() => {
    setUnauthorizedHandler(logout)
    if (tokenStore.get()) {
      api.me().then(setUser).catch(logout).finally(() => setLoading(false))
    }
  }, [logout])

  const accept = (r: AuthResponse) => { tokenStore.set(r.token); setUser(r.user) }

  const value = useMemo<AuthState>(() => ({
    user, loading, logout,
    setSession: (r: AuthResponse) => accept(r),
    login: async (e, p) => accept(await api.login(e, p)),
    register: async (n, e, p, r) => accept(await api.register(n, e, p, r)),
  }), [user, loading, logout])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth(): AuthState {
  const v = useContext(Ctx)
  if (!v) throw new Error('useAuth fuera de AuthProvider')
  return v
}
