import { useCallback, useEffect, useMemo, useState } from 'react'
import api from '../../services/api.js'
import { AuthContext } from './authContext.js'
import { clearAuthSession, getAuthSession, saveAuthSession } from './authSession.js'
import { signOutAdmin } from './adminSession.js'
import { clearPortalSession } from './portalSession.js'

function persistLegacySessions(session, remember) {
  signOutAdmin()
  clearPortalSession()

  if (!session) return

  if (session.role === 'Clinic Administrator') {
    const store = remember ? localStorage : sessionStorage
    localStorage.removeItem('cms-admin-session-dev')
    sessionStorage.removeItem('cms-admin-session-dev')
    store.setItem('cms-admin-session-dev', JSON.stringify(session))
    return
  }

  const store = remember ? localStorage : sessionStorage
  localStorage.removeItem('cms-portal-session-dev')
  sessionStorage.removeItem('cms-portal-session-dev')
  store.setItem('cms-portal-session-dev', JSON.stringify(session))
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getAuthSession())
  const [loading, setLoading] = useState(Boolean(getAuthSession()?.token))

  const applySession = useCallback((session, remember = true) => {
    if (!session) {
      clearAuthSession()
      persistLegacySessions(null)
      setUser(null)
      return
    }

    saveAuthSession(session, remember)
    persistLegacySessions(session, remember)
    setUser(session)
  }, [])

  const signOut = useCallback(async () => {
    try {
      if (getAuthSession()?.token) {
        await api.post('/auth/logout')
      }
    } catch {
      // Local session is cleared even if the logout request fails.
    } finally {
      applySession(null)
    }
  }, [applySession])

  useEffect(() => {
    const session = getAuthSession()
    if (!session?.token) {
      setLoading(false)
      return undefined
    }

    let cancelled = false

    api.get('/auth/me')
      .then((response) => {
        if (cancelled) return
        const nextUser = response.data?.data?.user
        if (!nextUser) {
          applySession(null)
          return
        }
        applySession({ ...session, ...nextUser, token: session.token }, Boolean(localStorage.getItem('cms-auth-session')))
      })
      .catch(() => {
        if (!cancelled) applySession(null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [applySession])

  const value = useMemo(() => ({
    user,
    loading,
    applySession,
    signOut,
  }), [user, loading, applySession, signOut])

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}
