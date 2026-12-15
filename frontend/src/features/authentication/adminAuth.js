import { temporaryAdminAccount } from './adminCredentials.js'
import { saveAdminSession } from './adminSession.js'
import { clearPortalSession } from './portalSession.js'

/**
 * Validates the temporary admin account and stores a session.
 * Replace this function with the admin login API later.
 * Session storage stays in adminSession.js.
 */
export function signInAdmin({ identifier, password, remember }) {
  const entered = identifier.trim().toLowerCase()
  const emailMatches = entered === temporaryAdminAccount.email.toLowerCase()
  const usernameMatches = entered === temporaryAdminAccount.username.toLowerCase()
  const passwordMatches = password === temporaryAdminAccount.password

  if ((!emailMatches && !usernameMatches) || !passwordMatches) {
    return {
      ok: false,
      message: 'Invalid email/username or password.',
    }
  }

  const session = {
    email: temporaryAdminAccount.email,
    username: temporaryAdminAccount.username,
    name: temporaryAdminAccount.name,
    role: temporaryAdminAccount.role,
  }

  clearPortalSession()
  saveAdminSession(session, remember)

  return { ok: true, session }
}
