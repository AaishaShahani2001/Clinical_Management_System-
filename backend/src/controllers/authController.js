import { sendSuccess } from '../utils/apiResponse.js'
import { getCurrentUser, login, logout, signup, verifyEmail } from '../services/authService.js'
import { HTTP_STATUS } from '../constants/httpStatus.js'
import { getRequestContext } from '../utils/requestContext.js'

export async function signupController(req, res) {
  const result = await signup(req.body, getRequestContext(req))
  const isPatient = result.user?.roleKey === 'patient'
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: isPatient
      ? 'Account created. You can sign in to the Patient Portal.'
      : 'Account created. Your registration is awaiting Admin review and role assignment.',
    data: { user: result.user },
  })
}

export async function verifyEmailController(req, res) {
  const user = await verifyEmail(req.body?.token || req.query?.token, getRequestContext(req))
  return sendSuccess(res, {
    message: 'Email verified. Your account is awaiting Admin review and role assignment.',
    data: { user },
  })
}

export async function loginController(req, res) {
  const result = await login(req.body, getRequestContext(req))
  return sendSuccess(res, {
    message: 'Signed in successfully.',
    data: result,
  })
}

export async function meController(req, res) {
  const user = await getCurrentUser(req.user.numericId)
  return sendSuccess(res, {
    message: 'Authenticated user retrieved.',
    data: { user },
  })
}

export async function logoutController(req, res) {
  await logout(req.user, getRequestContext(req))
  return sendSuccess(res, {
    message: 'Signed out successfully.',
    data: {},
  })
}
