import { ROLES } from '../../utils/roles.js'
import { signOutAdmin } from './adminSession.js'
import mockCredentials from './config/mockCredentials.js'
import { savePortalSession } from './portalSession.js'

const portalRoles = {
  patient: ROLES.PATIENT,
  receptionist: ROLES.RECEPTIONIST,
  doctor: ROLES.DOCTOR,
}

const dashboardRoutes = {
  [ROLES.PATIENT]: '/patient',
  [ROLES.RECEPTIONIST]: '/receptionist',
  [ROLES.DOCTOR]: '/doctor',
}

function findAccount(identifier) {
  const entered = identifier.trim().toLowerCase()

  return mockCredentials.find((account) => {
    const emailMatches = entered === account.email.toLowerCase()
    const idMatches = entered === account.id.toLowerCase()
    return emailMatches || idMatches
  })
}

/**
 * Validates a patient, receptionist, or doctor against the sample accounts.
 * Replace this function with the portal login API later.
 */
export function signInPortal({ portal, identifier, password, remember }) {
  const expectedRole = portalRoles[portal]
  const account = findAccount(identifier)
  const passwordMatches = account?.password === password

  if (!account || !passwordMatches) {
    if (!expectedRole) {
      return {
        ok: false,
        message: 'Sign-in is not available for this portal yet.',
      }
    }

    return {
      ok: false,
      message: 'Invalid email/username or password.',
    }
  }

  if (!expectedRole || account.role !== expectedRole) {
    return {
      ok: false,
      message: `This account belongs to the ${account.role} portal. Select that portal to continue.`,
    }
  }

  const session = {
    id: account.id,
    email: account.email,
    name: account.name,
    role: account.role,
  }

  signOutAdmin()
  savePortalSession(session, remember)

  const redirectTo = dashboardRoutes[account.role] ?? null

  if (!redirectTo) {
    return {
      ok: true,
      session,
      redirectTo: null,
      message: `Signed in. The ${account.role.toLowerCase()} dashboard is not available yet.`,
    }
  }

  return { ok: true, session, redirectTo }
}
