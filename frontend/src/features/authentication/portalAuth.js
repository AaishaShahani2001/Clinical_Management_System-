import api from '../../services/api.js'
import { ROLES } from '../../utils/roles.js'
import { signOutAdmin } from './adminSession.js'
import mockCredentials from './config/mockCredentials.js'
import { savePortalSession } from './portalSession.js'

const portalRoles = {
  patient: ROLES.PATIENT,
  receptionist: ROLES.RECEPTIONIST,
  doctor: ROLES.DOCTOR,
  billing: ROLES.BILLING_STAFF,
}

const dashboardRoutes = {
  [ROLES.PATIENT]: '/patient',
  [ROLES.RECEPTIONIST]: '/receptionist',
  [ROLES.DOCTOR]: '/doctor',
  [ROLES.BILLING_STAFF]: '/billing-staff/billing',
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
 * Validates a patient, receptionist, doctor, or billing staff account against the sample accounts.
 * Used as fallback when the backend login API is unavailable.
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
    specialty: account.specialty || '',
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

/**
 * Authenticates via backend /auth/login API and falls back to Aisha's
 * local portal auth when the backend server is offline in development.
 */
export async function signInPortalWithApi({ portal: selectedPortal, identifier, password, remember }) {
  // Known accounts go to their own portal, whichever tab is selected.
  const knownRole = findAccount(identifier)?.role
  const portal = Object.keys(portalRoles).find((key) => portalRoles[key] === knownRole) ?? selectedPortal

  const expectedRole = portalRoles[portal]
  if (!expectedRole) {
    return {
      ok: false,
      message: 'Sign-in is not available for this portal yet.',
    }
  }

  try {
    const response = await api.post('/auth/login', {
      portal,
      identifier: identifier.trim(),
      password,
    })
    const payload = response?.data?.data ?? response?.data ?? {}
    const account = payload.user ?? payload.session ?? payload

    if (account?.id && account?.role) {
      if (account.role !== expectedRole) {
        return {
          ok: false,
          message: `This account belongs to the ${account.role} portal. Select that portal to continue.`,
        }
      }

      const session = {
        id: account.id,
        email: account.email ?? identifier.trim(),
        name: account.name ?? account.fullName ?? 'Portal User',
        role: account.role,
        specialty: account.specialty ?? '',
        token: payload.token ?? payload.accessToken ?? account.token ?? '',
      }

      signOutAdmin()
      savePortalSession(session, remember)

      return {
        ok: true,
        session,
        redirectTo: dashboardRoutes[session.role] ?? null,
      }
    }
  } catch (error) {
    if (error?.response && [400, 401, 403].includes(error.response.status)) {
      return {
        ok: false,
        message: error.response.data?.message || 'Invalid email/username or password.',
      }
    }
  }

  return signInPortal({ portal, identifier, password, remember })
}
