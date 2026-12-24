import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { api, TOKEN_KEY } from '../services/api'
import { AuthContext } from './auth-context'
import type { User } from '../types'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)))

  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return
    api.me()
      .then(({ user: currentUser }) => setUser(currentUser))
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY)
        setUser(null)
      })
      .finally(() => setLoading(false))
  }, [])

  async function signIn(email: string, password: string) {
    const result = await api.login(email, password)
    localStorage.setItem(TOKEN_KEY, result.token)
    setUser(result.user)
  }

  async function signUp(name: string, email: string, password: string, role: User['role']) {
    const result = await api.register(name, email, password, role)
    localStorage.setItem(TOKEN_KEY, result.token)
    setUser(result.user)
  }

  function signOut() {
    localStorage.removeItem(TOKEN_KEY)
    setUser(null)
  }

  const value = useMemo(() => ({ user, loading, signIn, signUp, signOut }), [user, loading])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
