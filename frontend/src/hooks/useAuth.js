import { useContext } from 'react'
import { AuthContext } from '../features/authentication/authContext.js'
import { getAdminSession, signOutAdmin } from '../features/authentication/adminSession.js'
import { getAuthSession } from '../features/authentication/authSession.js'
import { clearPortalSession, getPortalSession } from '../features/authentication/portalSession.js'

export default function useAuth() {
  const context = useContext(AuthContext)
  const fallbackUser = getAuthSession() || getAdminSession() || getPortalSession()

  if (context) {
    return context
  }

  function signOut() {
    signOutAdmin()
    clearPortalSession()
  }

  return { user: fallbackUser, loading: false, signOut, applySession: () => {} }
}
