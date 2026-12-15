import { getAdminSession, signOutAdmin } from '../features/authentication/adminSession.js'
import { clearPortalSession, getPortalSession } from '../features/authentication/portalSession.js'

export default function useAuth() {
  const user = getAdminSession() || getPortalSession()

  function signOut() {
    signOutAdmin()
    clearPortalSession()
  }

  return { user, signOut }
}
