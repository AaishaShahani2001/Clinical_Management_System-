import { HTTP_STATUS } from '../constants/httpStatus.js'
import prisma from '../config/database.js'
import { findAuditLogById, listAuditLogFilterOptions, listAuditLogs } from '../repositories/auditLogRepository.js'
import { createError, parseResourceId } from '../utils/appError.js'
import { toDatePart, toIsoDate, toTimePart } from '../utils/dateTime.js'
import { getFilters, parseDateBound } from '../utils/filter.js'
import { buildPaginationMeta, getPagination } from '../utils/pagination.js'
import { getSearchTerm } from '../utils/search.js'
import { formatUserId } from '../utils/serializers.js'
import { getSorting } from '../utils/sorting.js'

const STATUS_TO_CLIENT = {
  SUCCESSFUL: 'successful',
  FAILED: 'failed',
  WARNING: 'warning',
}

function formatLogId(id) {
  return `LOG-${id}`
}

function toDbStatus(status) {
  const normalized = String(status || '').trim().toUpperCase()
  if (normalized === 'SUCCESS') return 'SUCCESSFUL'
  if (['SUCCESSFUL', 'FAILED', 'WARNING'].includes(normalized)) return normalized
  return null
}

function serializeLog(record) {
  return {
    id: formatLogId(record.id),
    numericId: record.id,
    actor: record.actorName,
    actorId: record.actorId ? formatUserId(record.actorId) : '',
    role: record.roleName,
    action: record.action,
    module: record.module,
    resource: record.resource || '—',
    description: record.description || '',
    date: toDatePart(record.createdAt),
    time: toTimePart(record.createdAt),
    createdAt: toIsoDate(record.createdAt),
    ip: record.ip || '—',
    userAgent: record.userAgent || '',
    status: STATUS_TO_CLIENT[record.status] || 'successful',
  }
}

function buildWhere(query) {
  const search = getSearchTerm(query)
  const filters = getFilters(query, ['user', 'actor', 'role', 'module', 'action', 'eventType', 'status'])
  const from = parseDateBound(query.from)
  const to = parseDateBound(query.to, true)
  const where = {}

  if (filters.user || filters.actor) {
    where.actorName = filters.user || filters.actor
  }
  if (filters.role) where.roleName = filters.role
  if (filters.module) where.module = filters.module
  if (filters.action || filters.eventType) where.action = filters.action || filters.eventType

  const status = toDbStatus(filters.status)
  if (status) where.status = status

  if (from || to) {
    where.createdAt = {}
    if (from) where.createdAt.gte = from
    if (to) where.createdAt.lte = to
  }

  if (search) {
    where.OR = [
      { actorName: { contains: search } },
      { action: { contains: search } },
      { module: { contains: search } },
      { resource: { contains: search } },
      { description: { contains: search } },
      { roleName: { contains: search } },
    ]
    const idMatch = search.match(/^(?:LOG-)?(\d+)$/i)
    if (idMatch) where.OR.push({ id: Number(idMatch[1]) })
  }

  return where
}

export async function getAuditLogs(query = {}) {
  const pagination = getPagination(query, { defaultLimit: 10 })
  const sorting = getSorting(query, { allowedFields: ['createdAt', 'action', 'module', 'status'] })
  const where = buildWhere(query)
  const { records, total } = await listAuditLogs({
    where,
    skip: pagination.skip,
    take: pagination.limit,
    orderBy: { [sorting.field]: sorting.order },
  })
  const options = await listAuditLogFilterOptions()
  const countWhere = { ...where }
  delete countWhere.status
  const [successful, failed, warning] = await Promise.all([
    prisma.auditLog.count({ where: { ...countWhere, status: 'SUCCESSFUL' } }),
    prisma.auditLog.count({ where: { ...countWhere, status: 'FAILED' } }),
    prisma.auditLog.count({ where: { ...countWhere, status: 'WARNING' } }),
  ])

  return {
    records: records.map(serializeLog),
    pagination: buildPaginationMeta({ ...pagination, total }),
    summary: {
      total: where.status ? total : successful + failed + warning,
      successful: where.status === 'SUCCESSFUL' ? total : where.status ? 0 : successful,
      failed: where.status === 'FAILED' ? total : where.status ? 0 : failed,
      warning: where.status === 'WARNING' ? total : where.status ? 0 : warning,
    },
    filters: options,
  }
}

export async function getAuditLogById(idValue) {
  const id = parseResourceId(idValue)
  if (!id) {
    throw createError('Audit log record not found.', HTTP_STATUS.NOT_FOUND)
  }

  const record = await findAuditLogById(id)
  if (!record) {
    throw createError('Audit log record not found.', HTTP_STATUS.NOT_FOUND)
  }

  return serializeLog(record)
}
