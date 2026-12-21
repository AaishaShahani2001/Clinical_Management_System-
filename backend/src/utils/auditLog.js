import { createAuditHistory } from '../repositories/auditHistoryRepository.js'
import { createAuditLog } from '../repositories/auditLogRepository.js'
import { actorSnapshot } from './requestContext.js'
import { sanitizeAuditValues } from './auditSanitize.js'
import logger from './logger.js'

function toAuditStatus(status) {
  const normalized = String(status || 'SUCCESSFUL').toUpperCase()
  if (normalized === 'FAILED' || normalized === 'WARNING' || normalized === 'SUCCESSFUL') {
    return normalized
  }
  if (normalized === 'SUCCESS') return 'SUCCESSFUL'
  return 'SUCCESSFUL'
}

export async function recordAuditHistory({
  actor = null,
  action,
  module,
  entityType,
  entityId = null,
  description = null,
  oldValues = null,
  newValues = null,
  ip = null,
  tx = null,
} = {}) {
  const snapshot = actorSnapshot(actor)

  try {
    return await createAuditHistory({
      userId: snapshot.userId,
      actorName: snapshot.actorName,
      roleName: snapshot.roleName,
      action,
      module,
      entityType,
      entityId: entityId ? String(entityId) : null,
      description,
      oldValues: sanitizeAuditValues(oldValues),
      newValues: sanitizeAuditValues(newValues),
      ip,
    }, tx)
  } catch (error) {
    logger.error('Failed to record audit history', { reason: error.message, action, module })
    if (tx) throw error
    return null
  }
}

export async function recordAuditLog({
  actor = null,
  action,
  module,
  resource = null,
  description = null,
  ip = 'unknown',
  userAgent = null,
  status = 'SUCCESSFUL',
  tx = null,
} = {}) {
  const snapshot = actorSnapshot(actor)

  try {
    return await createAuditLog({
      actorId: snapshot.userId,
      actorName: snapshot.actorName,
      roleName: snapshot.roleName,
      action,
      module,
      resource: resource ? String(resource) : null,
      description,
      ip: ip || 'unknown',
      userAgent,
      status: toAuditStatus(status),
    }, tx)
  } catch (error) {
    logger.error('Failed to record audit log', { reason: error.message, action, module })
    if (tx) throw error
    return null
  }
}

export async function recordAdminChange({
  actor,
  context = {},
  action,
  module,
  entityType,
  entityId,
  description,
  oldValues = null,
  newValues = null,
  tx = null,
} = {}) {
  await recordAuditHistory({
    actor,
    action,
    module,
    entityType,
    entityId,
    description,
    oldValues,
    newValues,
    ip: context.ip || null,
    tx,
  })

  await recordAuditLog({
    actor,
    action,
    module,
    resource: entityId,
    description,
    ip: context.ip || 'unknown',
    userAgent: context.userAgent || null,
    status: 'SUCCESSFUL',
    tx,
  })
}
