import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import * as authService from '../services/authService.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => authService.getStoredSession())

  const login = useCallback(async (credentials) => {
    const u = await authService.login(credentials)
    setUser(u)
    return u
  }, [])

  const register = useCallback(async (details) => {
    const u = await authService.register(details)
    setUser(u)
    return u
  }, [])

  const resetPassword = useCallback(async (details) => {
    const u = await authService.resetPassword(details)
    setUser(u)
    return u
  }, [])

  const logout = useCallback(() => {
    authService.clearSession()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      login,
      register,
      resetPassword,
      logout,
      forgotPassword: authService.forgotPassword,
    }),
    [user, login, register, resetPassword, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
