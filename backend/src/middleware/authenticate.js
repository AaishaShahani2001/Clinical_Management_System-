import { findUserById } from '../repositories/userRepository.js'
import { HTTP_STATUS } from '../constants/httpStatus.js'
import { createError } from '../utils/appError.js'
import { recordAuditLog } from '../utils/auditLog.js'
import { verifyToken } from '../utils/jwt.js'
import { getRequestContext } from '../utils/requestContext.js'
import { serializeAuthUser } from '../utils/serializers.js'

function readBearerToken(req) {
  const header = req.headers.authorization || ''
  if (!header.startsWith('Bearer ')) return null
  return header.slice(7).trim()
}

async function recordRejectedAccess(req, description, status = 'FAILED') {
  const context = getRequestContext(req)
  await recordAuditLog({
    action: 'Unauthorized access',
    module: 'Authorization',
    resource: req.originalUrl,
    description,
    ip: context.ip,
    userAgent: context.userAgent,
    status,
  })
}

export async function authenticate(req, res, next) {
  try {
    const token = readBearerToken(req)
    if (!token) {
      await recordRejectedAccess(req, 'A protected request arrived without an authentication token.')
      throw createError('Authentication required.', HTTP_STATUS.UNAUTHORIZED)
    }

    let payload
    try {
      payload = verifyToken(token)
    } catch (error) {
      await recordRejectedAccess(req, 'A protected request used an invalid or expired authentication token.')
      throw error
    }

    const userId = Number(payload.sub)
    if (!Number.isInteger(userId)) {
      await recordRejectedAccess(req, 'A protected request used an invalid authentication token.')
      throw createError('Invalid authentication token.', HTTP_STATUS.UNAUTHORIZED)
    }

    const user = await findUserById(userId)
    if (!user) {
      await recordRejectedAccess(req, 'A protected request used a token for an unknown account.')
      throw createError('Authentication required.', HTTP_STATUS.UNAUTHORIZED)
    }

    if (user.status !== 'ACTIVE') {
      await recordRejectedAccess(
        req,
        `${user.name} attempted to use a protected resource while the account is ${user.status.toLowerCase()}.`,
        'WARNING',
      )
      throw createError('This account is not allowed to access protected resources.', HTTP_STATUS.FORBIDDEN)
    }

    req.user = serializeAuthUser(user)
    req.authUser = user
    next()
  } catch (error) {
    next(error)
  }
}
