import prisma from '../config/database.js'
import { HTTP_STATUS } from '../constants/httpStatus.js'
import {
  countDoctorsBySpecialization,
  createSpecialization,
  deleteSpecialization,
  findSpecializationByCode,
  findSpecializationById,
  findSpecializationByName,
  listAllSpecializations,
  listSpecializations,
  updateSpecialization,
} from '../repositories/specializationRepository.js'
import { createError, parseResourceId } from '../utils/appError.js'
import { recordAdminChange } from '../utils/auditLog.js'
import { getFilters } from '../utils/filter.js'
import { buildPaginationMeta, getPagination } from '../utils/pagination.js'
import { getSearchTerm } from '../utils/search.js'
import { formatSpecializationId, toClientStatus, toDbStatus } from '../utils/serializers.js'
import { getSorting } from '../utils/sorting.js'

function serializeSpecialization(spec) {
  return {
    id: formatSpecializationId(spec.id),
    numericId: spec.id,
    name: spec.name,
    code: spec.code,
    description: spec.description || '',
    status: spec.status === 'ACTIVE' ? 'Active' : 'Inactive',
    statusKey: toClientStatus(spec.status),
    doctorCount: spec._count?.doctors ?? 0,
    serviceCount: spec._count?.billingServices ?? 0,
  }
}

export async function resolveSpecialization(idOrName, tx) {
  const raw = String(idOrName ?? '').trim()
  if (!raw) return null
  const numericId = parseResourceId(raw)
  if (numericId && (/^\d+$/.test(raw) || /^SPC-/i.test(raw))) {
    return findSpecializationById(numericId, tx)
  }
  return findSpecializationByName(raw, tx)
}

function buildWhere(query) {
  const search = getSearchTerm(query)
  const filters = getFilters(query, ['status'])
  const where = {}

  if (filters.status) {
    where.status = toDbStatus(filters.status)
  }

  if (search) {
    where.OR = [
      { name: { contains: search } },
      { code: { contains: search } },
      { description: { contains: search } },
    ]
  }

  return where
}

export async function getSpecializations(query = {}) {
  const pagination = getPagination(query, { defaultLimit: 20 })
  const sorting = getSorting(query, {
    allowedFields: ['name', 'code', 'status', 'doctors'],
    defaultField: 'name',
    defaultOrder: 'asc',
  })
  const where = buildWhere(query)
  const orderBy =
    sorting.field === 'doctors'
      ? [{ doctors: { _count: sorting.order } }, { name: 'asc' }]
      : { [sorting.field]: sorting.order }

  const [{ records, total }, allSpecs, totalDoctors] = await Promise.all([
    listSpecializations({
      where,
      skip: pagination.skip,
      take: pagination.limit,
      orderBy,
    }),
    listAllSpecializations(),
    prisma.doctor.count(),
  ])

  const active = allSpecs.filter((item) => item.status === 'ACTIVE').length
  const doctorsAssigned = allSpecs.reduce((sum, item) => sum + (item._count?.doctors ?? 0), 0)
  const top = allSpecs
    .slice()
    .sort((a, b) => (b._count?.doctors ?? 0) - (a._count?.doctors ?? 0) || a.name.localeCompare(b.name))[0]

  return {
    records: records.map(serializeSpecialization),
    pagination: buildPaginationMeta({ ...pagination, total }),
    summary: {
      total: allSpecs.length,
      active,
      inactive: allSpecs.length - active,
      doctorsAssigned,
      totalDoctors,
      topSpecialization: top
        ? { id: formatSpecializationId(top.id), name: top.name, doctorCount: top._count?.doctors ?? 0 }
        : null,
    },
  }
}

export async function getSpecializationRecord(idValue) {
  const spec = await resolveSpecialization(idValue)
  if (!spec) {
    throw createError('Specialization not found.', HTTP_STATUS.NOT_FOUND)
  }
  return serializeSpecialization(spec)
}

async function assertUniqueSpecialization({ name, code, excludeId = null }, tx) {
  const byName = await findSpecializationByName(name, tx)
  if (byName && byName.id !== excludeId) {
    throw createError('A specialization with this name already exists.', HTTP_STATUS.CONFLICT, [
      { field: 'name', message: 'Another specialization already uses this name.' },
    ])
  }

  const byCode = await findSpecializationByCode(code, tx)
  if (byCode && byCode.id !== excludeId) {
    throw createError('A specialization with this code already exists.', HTTP_STATUS.CONFLICT, [
      { field: 'code', message: 'Another specialization already uses this code.' },
    ])
  }
}

export async function addSpecialization(payload, actor, context = {}) {
  const data = {
    name: String(payload.name).trim(),
    code: String(payload.code).trim().toUpperCase(),
    description: String(payload.description ?? '').trim() || null,
    status: payload.status ? toDbStatus(payload.status) : 'ACTIVE',
  }

  const created = await prisma.$transaction(async (tx) => {
    await assertUniqueSpecialization({ name: data.name, code: data.code }, tx)
    const spec = await createSpecialization(data, tx)

    await recordAdminChange({
      actor,
      context,
      action: 'Created specialization',
      module: 'Doctor Management',
      entityType: 'Specialization',
      entityId: formatSpecializationId(spec.id),
      description: `${actor.name} added specialization ${spec.name} (${spec.code}).`,
      newValues: { name: spec.name, code: spec.code, status: spec.status },
      tx,
    })

    return spec
  })

  return serializeSpecialization(created)
}

export async function editSpecialization(idValue, payload, actor, context = {}) {
  const existing = await resolveSpecialization(idValue)
  if (!existing) {
    throw createError('Specialization not found.', HTTP_STATUS.NOT_FOUND)
  }

  const data = {
    name: String(payload.name).trim(),
    code: String(payload.code).trim().toUpperCase(),
    description: String(payload.description ?? '').trim() || null,
    status: payload.status ? toDbStatus(payload.status) : existing.status,
  }

  const updated = await prisma.$transaction(async (tx) => {
    await assertUniqueSpecialization({ name: data.name, code: data.code, excludeId: existing.id }, tx)
    const next = await updateSpecialization(existing.id, data, tx)

    await recordAdminChange({
      actor,
      context,
      action: 'Updated specialization',
      module: 'Doctor Management',
      entityType: 'Specialization',
      entityId: formatSpecializationId(next.id),
      description: `${actor.name} updated specialization ${next.name} (${next.code}).`,
      oldValues: { name: existing.name, code: existing.code, status: existing.status },
      newValues: { name: next.name, code: next.code, status: next.status },
      tx,
    })

    return next
  })

  return serializeSpecialization(updated)
}

export async function changeSpecializationStatus(idValue, statusValue, actor, context = {}) {
  const existing = await resolveSpecialization(idValue)
  if (!existing) {
    throw createError('Specialization not found.', HTTP_STATUS.NOT_FOUND)
  }

  const nextStatus = toDbStatus(statusValue)
  const updated = await prisma.$transaction(async (tx) => {
    const next = await updateSpecialization(existing.id, { status: nextStatus }, tx)

    await recordAdminChange({
      actor,
      context,
      action: 'Updated specialization status',
      module: 'Doctor Management',
      entityType: 'Specialization',
      entityId: formatSpecializationId(next.id),
      description: `${actor.name} changed specialization ${next.name} from ${existing.status.toLowerCase()} to ${nextStatus.toLowerCase()}.`,
      oldValues: { status: existing.status },
      newValues: { status: nextStatus },
      tx,
    })

    return next
  })

  return serializeSpecialization(updated)
}

export async function removeSpecialization(idValue, actor, context = {}) {
  const existing = await resolveSpecialization(idValue)
  if (!existing) {
    throw createError('Specialization not found.', HTTP_STATUS.NOT_FOUND)
  }

  await prisma.$transaction(async (tx) => {
    const assignedDoctors = await countDoctorsBySpecialization(existing.id, tx)
    if (assignedDoctors > 0) {
      throw createError(
        `Cannot delete ${existing.name} because ${assignedDoctors} doctor(s) are assigned to it.`,
        HTTP_STATUS.CONFLICT,
      )
    }

    const linkedServices = await tx.billingService.count({ where: { specializationId: existing.id } })
    if (linkedServices > 0) {
      throw createError(
        `Cannot delete ${existing.name} because ${linkedServices} billing service(s) are linked to it. Set it to Inactive instead.`,
        HTTP_STATUS.CONFLICT,
      )
    }

    await deleteSpecialization(existing.id, tx)

    await recordAdminChange({
      actor,
      context,
      action: 'Deleted specialization',
      module: 'Doctor Management',
      entityType: 'Specialization',
      entityId: formatSpecializationId(existing.id),
      description: `${actor.name} deleted specialization ${existing.name} (${existing.code}).`,
      oldValues: { name: existing.name, code: existing.code, status: existing.status },
      tx,
    })
  })

  return { id: formatSpecializationId(existing.id), deleted: true }
}
