import crypto from 'node:crypto'
import prisma from '../config/database.js'
import { HTTP_STATUS } from '../constants/httpStatus.js'
import { ROLE_KEYS } from '../constants/roles.js'
import {
  DAY_ORDER,
  DAY_TO_CLIENT,
  DOCTOR_STATUS_TO_CLIENT,
  DOCTOR_STATUS_TO_DB,
  DOCTOR_TITLE_TO_CLIENT,
  DOCTOR_TITLE_TO_DB,
  GENDER_TO_CLIENT,
  GENDER_TO_DB,
  defaultScheduleDays,
} from '../constants/scheduling.js'
import {
  countDoctorClinicalReferences,
  countDoctors,
  createDoctor,
  deleteDoctor,
  findDoctorByCode,
  findDoctorById,
  findDoctorByNic,
  findDoctorBySlmcNo,
  findDoctorByUserId,
  findLatestDoctorCode,
  listDoctors,
  updateDoctor,
} from '../repositories/doctorRepository.js'
import { findRoleByKey } from '../repositories/roleRepository.js'
import { createUser, findUserByEmail, updateUser } from '../repositories/userRepository.js'
import { resolveSpecialization } from './specializationService.js'
import { createError } from '../utils/appError.js'
import { recordAdminChange } from '../utils/auditLog.js'
import { getFilters } from '../utils/filter.js'
import { buildPaginationMeta, getPagination } from '../utils/pagination.js'
import { hashPassword } from '../utils/password.js'
import { toDateOnlyISO } from '../utils/scheduleSlots.js'
import { getSearchTerm } from '../utils/search.js'
import { formatSpecializationId, formatUserId } from '../utils/serializers.js'
import { getSorting } from '../utils/sorting.js'

function normalizeDigits(value) {
  let next = String(value ?? '').replace(/\D/g, '')
  if (next.startsWith('94') && next.length >= 11) next = `0${next.slice(2)}`
  return next
}

function stripDoctorTitle(name) {
  return String(name ?? '').replace(/^(Dr\.?|Prof\.?)\s+/i, '').trim()
}

export function serializeDoctor(doctor) {
  const titleLabel = DOCTOR_TITLE_TO_CLIENT[doctor.title] || 'Dr.'
  const rawName = doctor.user?.name || ''
  const fullName = stripDoctorTitle(rawName) || rawName
  const scheduleByDay = new Map((doctor.scheduleDays || []).map((day) => [day.dayOfWeek, day]))
  const week = {}

  DAY_ORDER.forEach((dbDay) => {
    const row = scheduleByDay.get(dbDay)
    week[DAY_TO_CLIENT[dbDay]] = row
      ? {
          on: Boolean(row.isWorking),
          start: row.startTime || '',
          end: row.endTime || '',
          breakStart: row.breakStart || '',
          breakEnd: row.breakEnd || '',
        }
      : { on: false, start: '', end: '', breakStart: '', breakEnd: '' }
  })

  return {
    id: doctor.doctorCode,
    numericId: doctor.id,
    doctorCode: doctor.doctorCode,
    userId: formatUserId(doctor.userId),
    userNumericId: doctor.userId,
    title: titleLabel,
    fullName,
    displayName: `${titleLabel} ${fullName}`.trim(),
    gender: GENDER_TO_CLIENT[doctor.gender] || doctor.gender,
    nic: doctor.nic,
    slmcNo: doctor.slmcNo,
    specializationId: doctor.specializationId,
    specializationCode: formatSpecializationId(doctor.specializationId),
    specialization: doctor.specialization?.name || '',
    qualification: doctor.qualification,
    experienceYears: doctor.experienceYears,
    experience: doctor.experienceYears,
    consultationFee: Number(doctor.consultationFee),
    fee: Number(doctor.consultationFee),
    room: doctor.room || '',
    phone: doctor.user?.phone || '',
    email: doctor.user?.email || '',
    address: doctor.address || '',
    bio: doctor.bio || '',
    photo: doctor.user?.photo || '',
    slotMinutes: doctor.slotMinutes,
    status: DOCTOR_STATUS_TO_CLIENT[doctor.status] || doctor.status,
    statusCode: doctor.status,
    schedule: {
      slotMinutes: doctor.slotMinutes,
      week,
      leaves: (doctor.leaves || []).map((leave) => ({
        id: leave.id,
        fromDate: toDateOnlyISO(leave.fromDate),
        toDate: toDateOnlyISO(leave.toDate),
        reason: leave.reason,
      })),
    },
    counts: doctor._count || undefined,
    createdAt: doctor.createdAt ? doctor.createdAt.toISOString() : '',
    updatedAt: doctor.updatedAt ? doctor.updatedAt.toISOString() : '',
  }
}

export async function resolveDoctor(idValue, tx) {
  const raw = String(idValue ?? '').trim()
  if (!raw) return null
  if (/^DOC-/i.test(raw)) return findDoctorByCode(raw.toUpperCase(), tx)
  if (/^USR-/i.test(raw)) {
    const userId = Number(raw.replace(/\D/g, ''))
    return Number.isInteger(userId) ? findDoctorByUserId(userId, tx) : null
  }
  if (/^\d+$/.test(raw)) return findDoctorById(Number(raw), tx)
  return findDoctorByCode(raw, tx)
}

async function nextDoctorCode(tx) {
  const prefix = 'DOC-'
  const latest = await findLatestDoctorCode(prefix, tx)
  const serial = latest ? Number(latest.slice(prefix.length)) + 1 : 1
  return `${prefix}${String(serial).padStart(4, '0')}`
}

function buildWhere(query, actor) {
  const search = getSearchTerm(query)
  const filters = getFilters(query, ['status', 'specializationId', 'specialization'])
  const where = {}

  if (actor?.roleKey === ROLE_KEYS.PATIENT) {
    where.status = 'ACTIVE'
  } else if (filters.status) {
    const dbStatus = DOCTOR_STATUS_TO_DB[filters.status]
    if (dbStatus) where.status = dbStatus
  }

  if (filters.specializationId) {
    const num = Number(String(filters.specializationId).replace(/\D/g, ''))
    if (Number.isInteger(num) && num > 0) {
      where.specializationId = num
    }
  } else if (filters.specialization) {
    where.specialization = { name: filters.specialization }
  }

  if (search) {
    const phoneDigits = normalizeDigits(search)
    where.OR = [
      { doctorCode: { contains: search } },
      { nic: { contains: search } },
      { slmcNo: { contains: search } },
      { qualification: { contains: search } },
      { room: { contains: search } },
      { user: { name: { contains: search } } },
      { user: { email: { contains: search } } },
      { user: { phone: { contains: phoneDigits || search } } },
      { specialization: { name: { contains: search } } },
    ]
  }

  return where
}

export async function getDoctors(query = {}, actor = null) {
  const pagination = getPagination(query, { defaultLimit: 20 })
  const sorting = getSorting(query, {
    allowedFields: ['doctorCode', 'fullName', 'experienceYears', 'consultationFee', 'status', 'createdAt'],
    defaultField: 'doctorCode',
    defaultOrder: 'asc',
  })

  const where = buildWhere(query, actor)
  const orderBy =
    sorting.field === 'fullName'
      ? { user: { name: sorting.order } }
      : { [sorting.field]: sorting.order }

  const [{ records, total }, totalCount, activeCount, onLeaveCount, inactiveCount] = await Promise.all([
    listDoctors({
      where,
      skip: pagination.skip,
      take: pagination.limit,
      orderBy,
    }),
    countDoctors({}),
    countDoctors({ status: 'ACTIVE' }),
    countDoctors({ status: 'ON_LEAVE' }),
    countDoctors({ status: 'INACTIVE' }),
  ])

  return {
    records: records.map(serializeDoctor),
    pagination: buildPaginationMeta({ ...pagination, total }),
    summary: {
      total: totalCount,
      active: activeCount,
      onLeave: onLeaveCount,
      inactive: inactiveCount,
    },
  }
}

export async function getDoctorRecord(idValue, actor = null) {
  const doctor = await resolveDoctor(idValue)
  if (!doctor) {
    throw createError('Doctor not found.', HTTP_STATUS.NOT_FOUND)
  }

  if (actor?.roleKey === ROLE_KEYS.PATIENT && doctor.status !== 'ACTIVE') {
    throw createError('Doctor not found.', HTTP_STATUS.NOT_FOUND)
  }

  return serializeDoctor(doctor)
}

async function assertUniqueDoctor({ nic, slmcNo, email, excludeDoctorId = null, excludeUserId = null }, tx) {
  const existingNic = await findDoctorByNic(nic, tx)
  if (existingNic && existingNic.id !== excludeDoctorId) {
    throw createError('A doctor with this NIC already exists.', HTTP_STATUS.CONFLICT, [
      { field: 'nic', message: 'Another doctor already has this NIC.' },
    ])
  }

  const existingSlmc = await findDoctorBySlmcNo(slmcNo, tx)
  if (existingSlmc && existingSlmc.id !== excludeDoctorId) {
    throw createError('A doctor with this SLMC number already exists.', HTTP_STATUS.CONFLICT, [
      { field: 'slmcNo', message: 'Another doctor already has this SLMC number.' },
    ])
  }

  const existingUser = await findUserByEmail(email, tx)
  if (existingUser && existingUser.id !== excludeUserId) {
    if (existingUser.doctorProfile && existingUser.doctorProfile.id !== excludeDoctorId) {
      throw createError('Another doctor already uses this email.', HTTP_STATUS.CONFLICT, [
        { field: 'email', message: 'Another doctor already uses this email.' },
      ])
    }
    if (!excludeDoctorId && existingUser.role?.key !== ROLE_KEYS.DOCTOR) {
      throw createError('This email belongs to a non-doctor account.', HTTP_STATUS.CONFLICT, [
        { field: 'email', message: 'This email is already in use by another user.' },
      ])
    }
  }

  return existingUser
}

export async function registerDoctor(payload, actor, context = {}) {
  const titleDb = DOCTOR_TITLE_TO_DB[String(payload.title || 'Dr.').trim()] || 'DR'
  const titleLabel = DOCTOR_TITLE_TO_CLIENT[titleDb]
  const cleanName = stripDoctorTitle(payload.fullName ?? payload.name).replace(/\s+/g, ' ')
  const email = String(payload.email).trim().toLowerCase()
  const phone = normalizeDigits(payload.phone)
  const nic = String(payload.nic).trim().toUpperCase()
  const slmcNo = String(payload.slmcNo).trim()
  const statusDb = DOCTOR_STATUS_TO_DB[String(payload.status || 'Active').trim()] || 'ACTIVE'
  const slotMinutes = Number(payload.slotMinutes || 15)

  const created = await prisma.$transaction(async (tx) => {
    const specialization = await resolveSpecialization(payload.specializationId ?? payload.specialization, tx)
    if (!specialization) {
      throw createError('Selected specialization was not found.', HTTP_STATUS.UNPROCESSABLE_ENTITY, [
        { field: 'specializationId', message: 'Select a valid specialization.' },
      ])
    }
    if (specialization.status !== 'ACTIVE') {
      throw createError('Selected specialization is inactive.', HTTP_STATUS.UNPROCESSABLE_ENTITY, [
        { field: 'specializationId', message: 'Select an active specialization.' },
      ])
    }

    const existingUser = await assertUniqueDoctor({ nic, slmcNo, email }, tx)

    let linkedUser = existingUser
    if (!linkedUser) {
      const doctorRole = await findRoleByKey(ROLE_KEYS.DOCTOR)
      if (!doctorRole) {
        throw createError('Doctor role is not configured.', HTTP_STATUS.INTERNAL_SERVER_ERROR)
      }

      const outpatientDept = await tx.department.findUnique({ where: { name: 'Outpatient' } })
      const tempPassword = payload.password || `Doc@${crypto.randomBytes(6).toString('hex')}`
      const passwordHash = await hashPassword(tempPassword)

      linkedUser = await createUser(
        {
          name: `${titleLabel} ${cleanName}`.trim(),
          email,
          passwordHash,
          phone,
          photo: String(payload.photo ?? '').trim() || null,
          roleId: doctorRole.id,
          status: statusDb === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
          departmentId: outpatientDept?.id ?? null,
          designation: specialization.name,
        },
        tx,
      )
    }

    let doctorCode = await nextDoctorCode(tx)
    let doctor

    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        doctor = await createDoctor(
          {
            doctorCode,
            userId: linkedUser.id,
            specializationId: specialization.id,
            title: titleDb,
            gender: GENDER_TO_DB[String(payload.gender).trim()],
            nic,
            slmcNo,
            qualification: String(payload.qualification).trim(),
            experienceYears: Number(payload.experienceYears ?? payload.experience),
            consultationFee: Number(payload.consultationFee ?? payload.fee),
            room: String(payload.room ?? '').trim() || null,
            address: String(payload.address ?? '').trim() || null,
            bio: String(payload.bio ?? '').trim() || null,
            slotMinutes,
            status: statusDb,
            scheduleDays: {
              create: defaultScheduleDays(),
            },
          },
          tx,
        )
        break
      } catch (error) {
        if (error.code !== 'P2002' || attempt === 2) throw error
        doctorCode = await nextDoctorCode(tx)
      }
    }

    await recordAdminChange({
      actor,
      context,
      action: 'Created doctor',
      module: 'Doctor Management',
      entityType: 'Doctor',
      entityId: doctor.doctorCode,
      description: `${actor.name} registered ${titleLabel} ${cleanName} (${doctor.doctorCode}).`,
      newValues: {
        doctorCode: doctor.doctorCode,
        name: `${titleLabel} ${cleanName}`.trim(),
        specialization: specialization.name,
        slmcNo,
        consultationFee: Number(doctor.consultationFee),
        status: doctor.status,
      },
      tx,
    })

    return doctor
  })

  return serializeDoctor(created)
}

export async function updateDoctorRecord(idValue, payload, actor, context = {}) {
  const existing = await resolveDoctor(idValue)
  if (!existing) {
    throw createError('Doctor not found.', HTTP_STATUS.NOT_FOUND)
  }

  const titleDb = DOCTOR_TITLE_TO_DB[String(payload.title || DOCTOR_TITLE_TO_CLIENT[existing.title]).trim()] || existing.title
  const titleLabel = DOCTOR_TITLE_TO_CLIENT[titleDb]
  const cleanName = stripDoctorTitle(payload.fullName ?? payload.name).replace(/\s+/g, ' ')
  const email = String(payload.email).trim().toLowerCase()
  const phone = normalizeDigits(payload.phone)
  const nic = String(payload.nic).trim().toUpperCase()
  const slmcNo = String(payload.slmcNo).trim()
  const statusDb = payload.status
    ? DOCTOR_STATUS_TO_DB[String(payload.status).trim()] || existing.status
    : existing.status

  const updated = await prisma.$transaction(async (tx) => {
    const specialization = await resolveSpecialization(payload.specializationId ?? payload.specialization, tx)
    if (!specialization) {
      throw createError('Selected specialization was not found.', HTTP_STATUS.UNPROCESSABLE_ENTITY, [
        { field: 'specializationId', message: 'Select a valid specialization.' },
      ])
    }
    if (specialization.status !== 'ACTIVE' && specialization.id !== existing.specializationId) {
      throw createError('Selected specialization is inactive.', HTTP_STATUS.UNPROCESSABLE_ENTITY, [
        { field: 'specializationId', message: 'Select an active specialization.' },
      ])
    }

    await assertUniqueDoctor(
      {
        nic,
        slmcNo,
        email,
        excludeDoctorId: existing.id,
        excludeUserId: existing.userId,
      },
      tx,
    )

    await updateUser(
      existing.userId,
      {
        name: `${titleLabel} ${cleanName}`.trim(),
        email,
        phone,
        photo: payload.photo !== undefined ? (String(payload.photo).trim() || null) : existing.user?.photo,
        designation: specialization.name,
      },
      tx,
    )

    const next = await updateDoctor(
      existing.id,
      {
        specializationId: specialization.id,
        title: titleDb,
        gender: GENDER_TO_DB[String(payload.gender).trim()],
        nic,
        slmcNo,
        qualification: String(payload.qualification).trim(),
        experienceYears: Number(payload.experienceYears ?? payload.experience),
        consultationFee: Number(payload.consultationFee ?? payload.fee),
        room: String(payload.room ?? '').trim() || null,
        address: String(payload.address ?? '').trim() || null,
        bio: String(payload.bio ?? '').trim() || null,
        slotMinutes: payload.slotMinutes ? Number(payload.slotMinutes) : existing.slotMinutes,
        status: statusDb,
      },
      tx,
    )

    await recordAdminChange({
      actor,
      context,
      action: 'Updated doctor',
      module: 'Doctor Management',
      entityType: 'Doctor',
      entityId: existing.doctorCode,
      description: `${actor.name} updated doctor ${titleLabel} ${cleanName} (${existing.doctorCode}).`,
      oldValues: {
        specialization: existing.specialization?.name,
        consultationFee: Number(existing.consultationFee),
        status: existing.status,
      },
      newValues: {
        specialization: specialization.name,
        consultationFee: Number(next.consultationFee),
        status: next.status,
      },
      tx,
    })

    return next
  })

  return serializeDoctor(updated)
}

export async function changeDoctorStatus(idValue, statusValue, actor, context = {}) {
  const existing = await resolveDoctor(idValue)
  if (!existing) {
    throw createError('Doctor not found.', HTTP_STATUS.NOT_FOUND)
  }

  const statusDb = DOCTOR_STATUS_TO_DB[String(statusValue).trim()]
  const updated = await prisma.$transaction(async (tx) => {
    const next = await updateDoctor(existing.id, { status: statusDb }, tx)

    await recordAdminChange({
      actor,
      context,
      action: 'Updated doctor status',
      module: 'Doctor Management',
      entityType: 'Doctor',
      entityId: existing.doctorCode,
      description: `${actor.name} changed ${existing.doctorCode} status from ${existing.status} to ${statusDb}.`,
      oldValues: { status: existing.status },
      newValues: { status: statusDb },
      tx,
    })

    return next
  })

  return serializeDoctor(updated)
}

export async function removeDoctorRecord(idValue, actor, context = {}) {
  const existing = await resolveDoctor(idValue)
  if (!existing) {
    throw createError('Doctor not found.', HTTP_STATUS.NOT_FOUND)
  }

  await prisma.$transaction(async (tx) => {
    const refs = await countDoctorClinicalReferences(existing.id, tx)
    const totalRefs = refs.appointments + refs.consultations + refs.prescriptions + refs.invoices
    if (totalRefs > 0) {
      throw createError(
        'Doctor cannot be deleted because clinical or billing records exist. Set the doctor status to Inactive instead.',
        HTTP_STATUS.CONFLICT,
      )
    }

    await deleteDoctor(existing.id, tx)

    await recordAdminChange({
      actor,
      context,
      action: 'Deleted doctor',
      module: 'Doctor Management',
      entityType: 'Doctor',
      entityId: existing.doctorCode,
      description: `${actor.name} deleted doctor ${existing.doctorCode}.`,
      oldValues: { doctorCode: existing.doctorCode, status: existing.status },
      tx,
    })
  })

  return { id: existing.doctorCode, deleted: true }
}
