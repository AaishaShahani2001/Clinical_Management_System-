import api from '../../services/api.js'
import { homePathForRole } from '../../utils/roles.js'

function readErrorMessage(error, fallback) {
  return error?.response?.data?.message || fallback
}

export async function signInPortalWithApi({ identifier, password, remember }) {
  try {
    const response = await api.post('/auth/login', {
      identifier: identifier.trim(),
      password,
    })
    const payload = response?.data?.data ?? {}
    const account = payload.user

    if (!account?.id || !account?.role || !payload.token) {
      return {
        ok: false,
        message: 'Sign-in succeeded but the server response was incomplete.',
      }
    }

    const session = {
      ...account,
      token: payload.token,
    }

    return {
      ok: true,
      session,
      remember,
      redirectTo: homePathForRole(account.role),
      message: homePathForRole(account.role)
        ? ''
        : 'Your account is awaiting Admin review and role assignment.',
    }
  } catch (error) {
    return {
      ok: false,
      message: readErrorMessage(error, 'Invalid email/username or password.'),
    }
  }
}

export async function verifyEmailWithApi(token) {
  try {
    const response = await api.post('/auth/verify-email', { token })
    return {
      ok: true,
      message: response?.data?.message || 'Email verified. Your account is awaiting Admin review and role assignment.',
      user: response?.data?.data?.user ?? null,
    }
  } catch (error) {
    return {
      ok: false,
      message: readErrorMessage(error, 'Unable to verify this email address.'),
      errors: error?.response?.data?.errors || [],
    }
  }
}

export async function signUpWithApi(payload) {
  try {
    const response = await api.post('/auth/signup', payload)
    return {
      ok: true,
      message: response?.data?.message || 'Account created. Your registration is awaiting Admin review and role assignment.',
      user: response?.data?.data?.user ?? null,
      requiresVerification: Boolean(response?.data?.data?.requiresVerification),
      emailSent: Boolean(response?.data?.data?.emailSent),
    }
  } catch (error) {
    return {
      ok: false,
      message: readErrorMessage(error, 'Unable to create the account.'),
      errors: error?.response?.data?.errors || [],
    }
  }
}
