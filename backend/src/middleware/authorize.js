import { ROLE_KEYS } from '../constants/roles.js'
import { HTTP_STATUS } from '../constants/httpStatus.js'
import { createError } from '../utils/appError.js'
import { recordAuditLog } from '../utils/auditLog.js'
import { getRequestContext } from '../utils/requestContext.js'

function hasPermission(user, moduleKey, action) {
  const granted = user?.permissions?.[moduleKey] || []
  return granted.includes(String(action).toLowerCase())
}

async function recordDenied(req, description) {
  const context = getRequestContext(req)
  await recordAuditLog({
    actor: req.user,
    action: 'Unauthorized access',
    module: 'Authorization',
    resource: req.originalUrl,
    description,
    ip: context.ip,
    userAgent: context.userAgent,
    status: 'WARNING',
  })
}

export function authorize({ roles = [], permission = null } = {}) {
  return async function authorizeMiddleware(req, res, next) {
    const user = req.user

    if (!user) {
      await recordDenied(req, 'A protected request reached authorization without an authenticated user.')
      return next(createError('Authentication required.', HTTP_STATUS.UNAUTHORIZED))
    }

    if (user.roleKey === ROLE_KEYS.VISITOR) {
      await recordDenied(req, `${user.name} attempted to open a protected resource as a Visitor.`)
      return next(createError('Visitor accounts cannot access protected resources.', HTTP_STATUS.FORBIDDEN))
    }

    if (roles.length > 0 && !roles.includes(user.roleKey)) {
      await recordDenied(req, `${user.name} attempted an action reserved for another role.`)
      return next(createError('You do not have permission to perform this action.', HTTP_STATUS.FORBIDDEN))
    }

    if (permission && !hasPermission(user, permission.moduleKey, permission.action)) {
      await recordDenied(req, `${user.name} lacks ${permission.action} permission for ${permission.moduleKey}.`)
      return next(createError('You do not have permission to perform this action.', HTTP_STATUS.FORBIDDEN))
    }

    return next()
  }
}

export function authorizeSelfOrAdmin(getTargetUserId) {
  return function authorizeSelfOrAdminMiddleware(req, res, next) {
    const user = req.user
    if (!user) {
      return next(createError('Authentication required.', HTTP_STATUS.UNAUTHORIZED))
    }

    const targetUserId = Number(getTargetUserId(req))
    if (user.roleKey === ROLE_KEYS.ADMIN || user.numericId === targetUserId) {
      return next()
    }

    return next(createError('You can only access your own records.', HTTP_STATUS.FORBIDDEN))
  }
}
