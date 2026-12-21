import { HTTP_STATUS } from '../constants/httpStatus.js'
import { findAuditHistoryById, listAuditHistory, listAuditHistoryFilterOptions } from '../repositories/auditHistoryRepository.js'
import { createError, parseResourceId } from '../utils/appError.js'
import { toDatePart, toIsoDate, toTimePart } from '../utils/dateTime.js'
import { getFilters, parseDateBound } from '../utils/filter.js'
import { buildPaginationMeta, getPagination } from '../utils/pagination.js'
import { getSearchTerm } from '../utils/search.js'
import { formatUserId } from '../utils/serializers.js'
import { getSorting } from '../utils/sorting.js'

function formatHistoryId(id) {
  return `HIS-${id}`
}

function serializeHistory(record) {
  return {
    id: formatHistoryId(record.id),
    numericId: record.id,
    actor: record.actorName,
    actorId: record.userId ? formatUserId(record.userId) : '',
    role: record.roleName,
    action: record.action,
    module: record.module,
    entityType: record.entityType,
    resource: record.entityId || '—',
    description: record.description || '',
    oldValues: record.oldValues || null,
    newValues: record.newValues || null,
    date: toDatePart(record.createdAt),
    time: toTimePart(record.createdAt),
    createdAt: toIsoDate(record.createdAt),
    ip: record.ip || '—',
    status: 'successful',
    userStatus: record.user?.status ? String(record.user.status).toLowerCase() : null,
  }
}

function buildWhere(query) {
  const search = getSearchTerm(query)
  const filters = getFilters(query, ['user', 'actor', 'role', 'module', 'action', 'entityType'])
  const from = parseDateBound(query.from)
  const to = parseDateBound(query.to, true)
  const where = {}

  if (filters.user || filters.actor) {
    where.actorName = filters.user || filters.actor
  }
  if (filters.role) where.roleName = filters.role
  if (filters.module) where.module = filters.module
  if (filters.action) where.action = filters.action
  if (filters.entityType) where.entityType = filters.entityType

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
      { entityId: { contains: search } },
      { description: { contains: search } },
      { roleName: { contains: search } },
    ]
    const idMatch = search.match(/^(?:HIS-)?(\d+)$/i)
    if (idMatch) where.OR.push({ id: Number(idMatch[1]) })
  }

  return where
}

export async function getAuditHistory(query = {}) {
  const pagination = getPagination(query, { defaultLimit: 50 })
  const sorting = getSorting(query, { allowedFields: ['createdAt', 'action', 'module'] })
  const { records, total } = await listAuditHistory({
    where: buildWhere(query),
    skip: pagination.skip,
    take: pagination.limit,
    orderBy: { [sorting.field]: sorting.order },
  })
  const options = await listAuditHistoryFilterOptions()

  return {
    records: records.map(serializeHistory),
    pagination: buildPaginationMeta({ ...pagination, total }),
    summary: {
      total,
      successful: total,
      failed: 0,
      warning: 0,
    },
    filters: options,
  }
}

export async function getAuditHistoryById(idValue) {
  const id = parseResourceId(idValue)
  if (!id) {
    throw createError('Audit history record not found.', HTTP_STATUS.NOT_FOUND)
  }

  const record = await findAuditHistoryById(id)
  if (!record) {
    throw createError('Audit history record not found.', HTTP_STATUS.NOT_FOUND)
  }

  return serializeHistory(record)
}
