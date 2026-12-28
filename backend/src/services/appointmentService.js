import { HTTP_STATUS } from '../constants/httpStatus.js'
import { ROLE_KEYS } from '../constants/roles.js'
import {
  APPOINTMENT_CHANNEL_TO_CLIENT,
  APPOINTMENT_CHANNEL_TO_DB,
  APPOINTMENT_STATUS_TO_CLIENT,
  APPOINTMENT_STATUS_TO_DB,
  APPOINTMENT_TYPE_TO_CLIENT,
  APPOINTMENT_TYPE_TO_DB,
  DAY_ORDER,
  DOCTOR_TITLE_TO_CLIENT,
  MAX_BOOKING_DAYS,
  defaultScheduleDays,
} from '../constants/scheduling.js'
import {
  countAppointments,
  createAppointment,
  findAppointmentByCode,
  findAppointmentById,
  findAppointmentsMany,
  findLatestAppointmentCode,
  findPatientNonCancelledAppointmentsOnDate,
  listAppointments,
} from '../repositories/appointmentRepository.js'
import {
  findDoctorNonCancelledAppointmentsOnDate,
  listDoctorLeaves,
  listScheduleDays,
} from '../repositories/doctorAvailabilityRepository.js'
import { findDoctorByUserId } from '../repositories/doctorRepository.js'
import { findPatientByCode, findPatientById, findPatientByUserId } from '../repositories/patientRepository.js'
import { resolveDoctor } from './doctorService.js'
import { lockDoctorRow, runTransactionWithRetry } from '../utils/transaction.js'
import { createError } from '../utils/appError.js'
import {
  OPEN_APPOINTMENT_STATUSES,
  getAllowedNextStatuses,
} from '../utils/appointmentStatusRules.js'
import { recordAdminChange, recordAuditLog } from '../utils/auditLog.js'
import { balanceDue, deriveInvoiceStatus, sumPayments } from '../utils/currency.js'
import { buildPaginationMeta, getPagination } from '../utils/pagination.js'
import {
  addDaysISO,
  dayOfWeekFromISO,
  fromMinutes,
  generateDaySlots,
  nowMinutes,
  parseDateOnlyUTC,
  rangesOverlap,
  toDateOnlyISO,
  toMinutes,
  todayISO,
} from '../utils/scheduleSlots.js'
import { getSearchTerm } from '../utils/search.js'
import { getSorting } from '../utils/sorting.js'

function computeAge(dateOfBirth) {
  if (!dateOfBirth) return null
  const dob = dateOfBirth instanceof Date ? dateOfBirth : new Date(dateOfBirth)
  if (Number.isNaN(dob.getTime())) return null
  const now = new Date()
  let age = now.getFullYear() - dob.getFullYear()
  const monthDiff = now.getMonth() - dob.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < dob.getDate())) {
    age -= 1
  }
  return Math.max(0, age)
}

export function serializeAppointment(appt) {
  const startMin = toMinutes(appt.startTime) ?? 0
  const endTime = fromMinutes(startMin + (appt.durationMinutes || 15))
  const patientName = appt.patient ? `${appt.patient.firstName} ${appt.patient.lastName}`.trim() : ''
  const doctorTitle = DOCTOR_TITLE_TO_CLIENT[appt.doctor?.title] || 'Dr.'
  const doctorRawName = appt.doctor?.user?.name || ''
  const doctorDisplayName = doctorRawName.startsWith('Dr') || doctorRawName.startsWith('Prof')
    ? doctorRawName
    : `${doctorTitle} ${doctorRawName}`.trim()

  let invoiceSummary = null
  if (appt.invoice) {
    const paidTotal = sumPayments(appt.invoice.payments || [])
    const total = Number(appt.invoice.total)
    invoiceSummary = {
      id: appt.invoice.invoiceNumber,
      numericId: appt.invoice.id,
      invoiceNumber: appt.invoice.invoiceNumber,
      total,
      paidTotal,
      balanceDue: balanceDue(total, paidTotal),
      status: deriveInvoiceStatus(
        { total, dueDate: appt.invoice.dueDate },
        paidTotal,
      ),
      dueDate: toDateOnlyISO(appt.invoice.dueDate),
    }
  }

  return {
    id: appt.appointmentCode,
    numericId: appt.id,
    appointmentCode: appt.appointmentCode,
    patientId: appt.patient?.patientCode || '',
    patientNumericId: appt.patientId,
    patientName,
    patientPhone: appt.patient?.phone || '',
    patientEmail: appt.patient?.email || '',
    patientGender: appt.patient?.gender || '',
    patientAge: computeAge(appt.patient?.dateOfBirth),
    doctorId: appt.doctor?.doctorCode || '',
    doctorNumericId: appt.doctorId,
    doctorName: doctorDisplayName,
    specialization: appt.doctor?.specialization?.name || '',
    doctorRoom: appt.doctor?.room || '',
    consultationFee: appt.doctor ? Number(appt.doctor.consultationFee) : 0,
    date: toDateOnlyISO(appt.date),
    startTime: appt.startTime,
    time: appt.startTime,
    endTime,
    durationMinutes: appt.durationMinutes,
    duration: appt.durationMinutes,
    type: APPOINTMENT_TYPE_TO_CLIENT[appt.type] || appt.type,
    typeCode: appt.type,
    channel: APPOINTMENT_CHANNEL_TO_CLIENT[appt.channel] || appt.channel,
    channelCode: appt.channel,
    reason: appt.reason,
    notes: appt.notes || '',
    status: APPOINTMENT_STATUS_TO_CLIENT[appt.status] || appt.status,
    statusCode: appt.status,
    smsConfirmation: Boolean(appt.smsConfirmation),
    cancelReason: appt.cancelReason || '',
    cancelNotes: appt.cancelNotes || '',
    cancelledAt: appt.cancelledAt ? appt.cancelledAt.toISOString() : null,
    isLateCancel: Boolean(appt.isLateCancel),
    createdBy: appt.createdBy?.name || 'System',
    createdAt: appt.createdAt ? appt.createdAt.toISOString() : '',
    updatedAt: appt.updatedAt ? appt.updatedAt.toISOString() : '',
    allowedNextStatuses: getAllowedNextStatuses(appt, appt.statusHistory).map(
      (code) => APPOINTMENT_STATUS_TO_CLIENT[code] || code,
    ),
    statusHistory: (appt.statusHistory || []).map((entry) => ({
      id: entry.id,
      status: APPOINTMENT_STATUS_TO_CLIENT[entry.status] || entry.status,
      statusCode: entry.status,
      changedAt: entry.changedAt ? entry.changedAt.toISOString() : '',
      changedById: entry.changedById,
    })),
    reschedules: (appt.reschedules || []).map((entry) => ({
      id: entry.id,
      fromDate: toDateOnlyISO(entry.fromDate),
      fromTime: entry.fromTime,
      toDate: toDateOnlyISO(entry.toDate),
      toTime: entry.toTime,
      reason: entry.reason,
      notes: entry.notes || '',
      isLate: Boolean(entry.isLate),
      patientNotified: Boolean(entry.patientNotified),
      createdAt: entry.createdAt ? entry.createdAt.toISOString() : '',
    })),
    consultation: appt.consultation
      ? {
          id: appt.consultation.consultationCode,
          numericId: appt.consultation.id,
          status: appt.consultation.status,
          type: appt.consultation.type,
        }
      : null,
    invoice: invoiceSummary,
  }
}

export async function resolveAppointment(idValue, tx) {
  const raw = String(idValue ?? '').trim()
  if (!raw) return null
  if (/^APT-/i.test(raw)) return findAppointmentByCode(raw.toUpperCase(), tx)
  if (/^\d+$/.test(raw)) return findAppointmentById(Number(raw), tx)
  return findAppointmentByCode(raw, tx)
}

async function resolvePatientInput(idValue, tx) {
  const raw = String(idValue ?? '').trim()
  if (!raw) return null
  if (/^PAT-/i.test(raw)) return findPatientByCode(raw.toUpperCase(), tx)
  if (/^USR-/i.test(raw)) {
    const uid = Number(raw.replace(/\D/g, ''))
    return Number.isInteger(uid) ? findPatientByUserId(uid, tx) : null
  }
  if (/^\d+$/.test(raw)) return findPatientById(Number(raw), tx)
  return findPatientByCode(raw, tx)
}

async function nextAppointmentCode(tx) {
  const prefix = 'APT-'
  const latest = await findLatestAppointmentCode(prefix, tx)
  const serial = latest ? Number(latest.slice(prefix.length)) + 1 : 1
  return `${prefix}${String(serial).padStart(4, '0')}`
}

async function enforceAppointmentScope(appointment, actor, context = {}) {
  if (!actor) return

  if (actor.roleKey === ROLE_KEYS.DOCTOR) {
    const doctor = await findDoctorByUserId(actor.numericId)
    if (!doctor || appointment.doctorId !== doctor.id) {
      await recordAuditLog({
        actor,
        action: 'Unauthorized access',
        module: 'Appointment Management',
        resource: appointment.appointmentCode,
        description: `${actor.name} attempted to access another doctor's appointment.`,
        ip: context.ip,
        userAgent: context.userAgent,
        status: 'WARNING',
      })
      throw createError('You can only access your own appointments.', HTTP_STATUS.FORBIDDEN)
    }
  }

  if (actor.roleKey === ROLE_KEYS.PATIENT) {
    const patient = await findPatientByUserId(actor.numericId)
    if (!patient || appointment.patientId !== patient.id) {
      await recordAuditLog({
        actor,
        action: 'Unauthorized access',
        module: 'Appointment Management',
        resource: appointment.appointmentCode,
        description: `${actor.name} attempted to access another patient's appointment.`,
        ip: context.ip,
        userAgent: context.userAgent,
        status: 'WARNING',
      })
      throw createError('You can only access your own appointments.', HTTP_STATUS.FORBIDDEN)
    }
  }
}

async function assertSlotAvailabilityAndNoConflict(
  { doctor, patient, dateIso, startTime, excludeAppointmentId = null },
  tx,
) {
  const today = todayISO()
  const maxDate = addDaysISO(today, MAX_BOOKING_DAYS)

  if (doctor.status !== 'ACTIVE') {
    throw createError('Selected doctor is not currently accepting appointments.', HTTP_STATUS.UNPROCESSABLE_ENTITY, [
      { field: 'doctorId', message: 'Doctor is unavailable for bookings.' },
    ])
  }

  if (patient.status !== 'ACTIVE') {
    throw createError('Inactive patients cannot be booked for new appointments.', HTTP_STATUS.UNPROCESSABLE_ENTITY, [
      { field: 'patientId', message: 'Patient account is inactive.' },
    ])
  }

  if (dateIso < today || dateIso > maxDate) {
    throw createError(
      `Appointment date must be between ${today} and ${maxDate}.`,
      HTTP_STATUS.UNPROCESSABLE_ENTITY,
      [{ field: 'date', message: `Choose a date within the next ${MAX_BOOKING_DAYS} days.` }],
    )
  }

  const slotMinutes = doctor.slotMinutes || 15
  const startMin = toMinutes(startTime)
  const endMin = startMin + slotMinutes

  if (dateIso === today && startMin <= nowMinutes()) {
    throw createError('Cannot book a time slot that has already passed.', HTTP_STATUS.UNPROCESSABLE_ENTITY, [
      { field: 'startTime', message: 'Please choose a future time slot.' },
    ])
  }

  const [scheduleDays, leaves] = await Promise.all([
    listScheduleDays(doctor.id, tx),
    listDoctorLeaves(doctor.id, tx),
  ])

  const activeLeave = leaves.find((leave) => {
    const f = toDateOnlyISO(leave.fromDate)
    const t = toDateOnlyISO(leave.toDate)
    return dateIso >= f && dateIso <= t
  })
  if (activeLeave) {
    throw createError(
      `Doctor is on leave on ${dateIso} (${activeLeave.reason}).`,
      HTTP_STATUS.CONFLICT,
      [{ field: 'date', message: 'Doctor is on leave on this date.' }],
    )
  }

  const weekday = dayOfWeekFromISO(dateIso)
  const effectiveDays = scheduleDays.length ? scheduleDays : defaultScheduleDays()
  const dayConfig = effectiveDays.find((d) => d.dayOfWeek === weekday)
  const validStarts = generateDaySlots(dayConfig, slotMinutes)

  if (!validStarts.includes(startMin)) {
    throw createError(
      'Selected time is outside the doctor’s working slots or falls during a break.',
      HTTP_STATUS.UNPROCESSABLE_ENTITY,
      [{ field: 'startTime', message: 'Select an open slot from the doctor’s schedule.' }],
    )
  }

  const dateObj = parseDateOnlyUTC(dateIso)

  const doctorAppointments = await findDoctorNonCancelledAppointmentsOnDate(
    doctor.id,
    dateObj,
    excludeAppointmentId,
    tx,
  )
  const doctorClash = doctorAppointments.find((existing) => {
    const exStart = toMinutes(existing.startTime)
    const exEnd = exStart + (existing.durationMinutes || slotMinutes)
    return rangesOverlap(startMin, endMin, exStart, exEnd)
  })

  if (doctorClash) {
    throw createError(
      `Selected time slot is already booked (${doctorClash.appointmentCode}).`,
      HTTP_STATUS.CONFLICT,
      [{ field: 'startTime', message: 'That time slot is no longer available.' }],
    )
  }

  const patientAppointments = await findPatientNonCancelledAppointmentsOnDate(
    patient.id,
    dateObj,
    excludeAppointmentId,
    tx,
  )

  const patientTimeClash = patientAppointments.find((existing) => {
    const exStart = toMinutes(existing.startTime)
    const exEnd = exStart + (existing.durationMinutes || 15)
    return rangesOverlap(startMin, endMin, exStart, exEnd)
  })
  if (patientTimeClash) {
    throw createError(
      `This patient already has an overlapping appointment (${patientTimeClash.appointmentCode} at ${patientTimeClash.startTime}).`,
      HTTP_STATUS.CONFLICT,
      [{ field: 'startTime', message: 'Patient has another appointment at this time.' }],
    )
  }

  const sameDoctorSameDay = patientAppointments.find((existing) => existing.doctorId === doctor.id)
  if (sameDoctorSameDay) {
    throw createError(
      `This patient is already booked with this doctor on ${dateIso} (${sameDoctorSameDay.appointmentCode}).`,
      HTTP_STATUS.CONFLICT,
      [{ field: 'doctorId', message: 'Patient already has an appointment with this doctor on this day.' }],
    )
  }

  return { slotMinutes, dateObj }
}

export async function createAppointmentBooking(payload, actor, context = {}) {
  const dateIso = String(payload.date).slice(0, 10)
  const startTime = String(payload.startTime ?? payload.time).trim()
  const typeDb = APPOINTMENT_TYPE_TO_DB[String(payload.type || 'Consultation').trim()] || 'CONSULTATION'
  const channelDb = APPOINTMENT_CHANNEL_TO_DB[String(payload.channel || 'Walk-in').trim()] || 'WALK_IN'

  // Resolve the doctor first so the booking can lock that doctor's row.
  const doctorToLock = await resolveDoctor(payload.doctorId)

  const created = await runTransactionWithRetry(async (tx) => {
    if (doctorToLock) await lockDoctorRow(tx, doctorToLock.id)

    let patient
    if (actor.roleKey === ROLE_KEYS.PATIENT) {
      patient = await findPatientByUserId(actor.numericId, tx)
      if (!patient) {
        throw createError('Linked patient profile not found.', HTTP_STATUS.NOT_FOUND)
      }
      if (payload.patientId) {
        const requested = await resolvePatientInput(payload.patientId, tx)
        if (requested && requested.id !== patient.id) {
          throw createError('Patients can only book appointments for themselves.', HTTP_STATUS.FORBIDDEN)
        }
      }
    } else {
      patient = await resolvePatientInput(payload.patientId, tx)
      if (!patient) {
        throw createError('Patient not found.', HTTP_STATUS.NOT_FOUND)
      }
    }

    const doctor = await resolveDoctor(payload.doctorId, tx)
    if (!doctor) {
      throw createError('Doctor not found.', HTTP_STATUS.NOT_FOUND)
    }

    const { slotMinutes, dateObj } = await assertSlotAvailabilityAndNoConflict(
      { doctor, patient, dateIso, startTime },
      tx,
    )

    let appointmentCode = await nextAppointmentCode(tx)
    let appointment

    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        appointment = await createAppointment(
          {
            appointmentCode,
            patientId: patient.id,
            doctorId: doctor.id,
            date: dateObj,
            startTime,
            durationMinutes: slotMinutes,
            type: typeDb,
            channel: channelDb,
            reason: String(payload.reason).trim(),
            notes: String(payload.notes ?? '').trim() || null,
            status: 'SCHEDULED',
            smsConfirmation: payload.smsConfirmation !== undefined ? Boolean(payload.smsConfirmation) : true,
            createdById: actor.numericId,
            statusHistory: {
              create: {
                status: 'SCHEDULED',
                changedById: actor.numericId,
              },
            },
          },
          tx,
        )
        break
      } catch (error) {
        if (error.code !== 'P2002' || attempt === 2) throw error
        appointmentCode = await nextAppointmentCode(tx)
      }
    }

    await recordAdminChange({
      actor,
      context,
      action: 'Created appointment',
      module: 'Appointment Management',
      entityType: 'Appointment',
      entityId: appointment.appointmentCode,
      description: `${actor.name} booked ${appointment.appointmentCode} for ${patient.patientCode} with ${doctor.doctorCode} on ${dateIso} at ${startTime}.`,
      newValues: {
        appointmentCode: appointment.appointmentCode,
        patientCode: patient.patientCode,
        doctorCode: doctor.doctorCode,
        date: dateIso,
        startTime,
        status: appointment.status,
      },
      tx,
    })

    return appointment
  })

  return serializeAppointment(created)
}

function weekStartISO(isoDate) {
  const day = dayOfWeekFromISO(isoDate)
  const index = DAY_ORDER.indexOf(day)
  return addDaysISO(isoDate, -index)
}

async function buildListWhere(query, actor) {
  const where = {}
  const today = todayISO()
  const search = getSearchTerm(query)

  if (actor?.roleKey === ROLE_KEYS.DOCTOR) {
    const doctor = await findDoctorByUserId(actor.numericId)
    if (!doctor) {
      where.doctorId = -1
    } else {
      where.doctorId = doctor.id
    }
  } else if (query.doctorId) {
    const doctor = await resolveDoctor(query.doctorId)
    where.doctorId = doctor ? doctor.id : -1
  }

  if (actor?.roleKey === ROLE_KEYS.PATIENT) {
    const patient = await findPatientByUserId(actor.numericId)
    where.patientId = patient ? patient.id : -1
  } else if (query.patientId) {
    const patient = await resolvePatientInput(query.patientId)
    where.patientId = patient ? patient.id : -1
  }

  if (query.status && String(query.status).toLowerCase() !== 'all') {
    const statuses = String(query.status)
      .split(',')
      .map((s) => APPOINTMENT_STATUS_TO_DB[s.trim()])
      .filter(Boolean)
    if (statuses.length === 1) {
      where.status = statuses[0]
    } else if (statuses.length > 1) {
      where.status = { in: statuses }
    }
  }

  const range = String(query.range || '').trim().toLowerCase()
  if (range === 'today') {
    where.date = parseDateOnlyUTC(today)
  } else if (range === 'week') {
    const ws = weekStartISO(today)
    where.date = {
      gte: parseDateOnlyUTC(ws),
      lte: parseDateOnlyUTC(addDaysISO(ws, 6)),
    }
  } else if (range === 'upcoming') {
    where.date = { gte: parseDateOnlyUTC(today) }
  } else if (range === 'past') {
    where.date = { lte: parseDateOnlyUTC(today) }
  } else if (range === 'date' && query.date) {
    where.date = parseDateOnlyUTC(query.date)
  } else if (query.date) {
    where.date = parseDateOnlyUTC(query.date)
  } else if (query.from || query.to) {
    where.date = {
      ...(query.from ? { gte: parseDateOnlyUTC(query.from) } : {}),
      ...(query.to ? { lte: parseDateOnlyUTC(query.to) } : {}),
    }
  }

  if (search) {
    where.OR = [
      { appointmentCode: { contains: search } },
      { reason: { contains: search } },
      { patient: { firstName: { contains: search } } },
      { patient: { lastName: { contains: search } } },
      { patient: { patientCode: { contains: search } } },
      { patient: { phone: { contains: search } } },
      { doctor: { doctorCode: { contains: search } } },
      { doctor: { user: { name: { contains: search } } } },
    ]
  }

  return where
}

export async function getAppointments(query = {}, actor = null) {
  const pagination = getPagination(query, { defaultLimit: 10 })
  const sorting = getSorting(query, {
    allowedFields: ['date', 'patient', 'doctor', 'status', 'createdAt'],
    defaultField: 'date',
    defaultOrder: 'asc',
  })

  const where = await buildListWhere(query, actor)
  let orderBy
  if (sorting.field === 'patient') {
    orderBy = [{ patient: { firstName: sorting.order } }, { date: 'asc' }, { startTime: 'asc' }]
  } else if (sorting.field === 'doctor') {
    orderBy = [{ doctor: { user: { name: sorting.order } } }, { date: 'asc' }, { startTime: 'asc' }]
  } else if (sorting.field === 'date') {
    orderBy = [{ date: sorting.order }, { startTime: sorting.order }]
  } else {
    orderBy = [{ [sorting.field]: sorting.order }, { date: 'desc' }]
  }

  const today = todayISO()
  const todayDate = parseDateOnlyUTC(today)
  const next7Date = parseDateOnlyUTC(addDaysISO(today, 7))
  const last30Date = parseDateOnlyUTC(addDaysISO(today, -30))

  const [{ records, total }, todayTotal, next7Open, checkedInNow, closedLast30, missedLast30] = await Promise.all([
    listAppointments({
      where,
      skip: pagination.skip,
      take: pagination.limit,
      orderBy,
    }),
    countAppointments({ date: todayDate, status: { not: 'CANCELLED' } }),
    countAppointments({
      date: { gte: todayDate, lte: next7Date },
      status: { in: OPEN_APPOINTMENT_STATUSES },
    }),
    countAppointments({ status: 'CHECKED_IN' }),
    countAppointments({
      date: { gte: last30Date, lte: todayDate },
      status: { in: ['COMPLETED', 'CANCELLED', 'NO_SHOW'] },
    }),
    countAppointments({
      date: { gte: last30Date, lte: todayDate },
      status: { in: ['CANCELLED', 'NO_SHOW'] },
    }),
  ])

  return {
    records: records.map(serializeAppointment),
    pagination: buildPaginationMeta({ ...pagination, total }),
    summary: {
      todayTotal,
      next7DaysOpen: next7Open,
      checkedInNow,
      missedRate30d: closedLast30 ? Math.round((missedLast30 / closedLast30) * 100) : 0,
    },
  }
}

export async function getAppointmentSchedule(query = {}, actor = null) {
  const today = todayISO()
  const fromIso = query.from || query.date || today
  const toIso = query.to || query.date || fromIso

  const where = {
    date: {
      gte: parseDateOnlyUTC(fromIso),
      lte: parseDateOnlyUTC(toIso),
    },
  }

  if (actor?.roleKey === ROLE_KEYS.DOCTOR) {
    const doctor = await findDoctorByUserId(actor.numericId)
    where.doctorId = doctor ? doctor.id : -1
  } else if (query.doctorId) {
    const doctor = await resolveDoctor(query.doctorId)
    where.doctorId = doctor ? doctor.id : -1
  }

  if (query.specializationId) {
    const num = Number(String(query.specializationId).replace(/\D/g, ''))
    if (Number.isInteger(num) && num > 0) {
      where.doctor = { specializationId: num }
    }
  }

  const records = await findAppointmentsMany({
    where,
    orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
  })

  return {
    from: fromIso,
    to: toIso,
    total: records.length,
    appointments: records.map(serializeAppointment),
  }
}

export async function getAppointmentRecord(idValue, actor, context = {}) {
  const appointment = await resolveAppointment(idValue)
  if (!appointment) {
    throw createError('Appointment not found.', HTTP_STATUS.NOT_FOUND)
  }

  await enforceAppointmentScope(appointment, actor, context)
  return serializeAppointment(appointment)
}

export async function getPatientAppointmentsList(patientIdValue, actor, context = {}) {
  let patient = null
  if (actor.roleKey === ROLE_KEYS.PATIENT) {
    patient = await findPatientByUserId(actor.numericId)
    if (!patient) {
      throw createError('Patient record not found.', HTTP_STATUS.NOT_FOUND)
    }
    const requested = await resolvePatientInput(patientIdValue)
    if (requested && requested.id !== patient.id) {
      await recordAuditLog({
        actor,
        action: 'Unauthorized access',
        module: 'Appointment Management',
        resource: requested.patientCode,
        description: `${actor.name} attempted to list another patient's appointments.`,
        ip: context.ip,
        userAgent: context.userAgent,
        status: 'WARNING',
      })
      throw createError('You can only access your own appointments.', HTTP_STATUS.FORBIDDEN)
    }
  } else {
    patient = await resolvePatientInput(patientIdValue)
    if (!patient) {
      throw createError('Patient record not found.', HTTP_STATUS.NOT_FOUND)
    }
  }

  const records = await findAppointmentsMany({
    where: { patientId: patient.id },
    orderBy: [{ date: 'desc' }, { startTime: 'desc' }],
  })

  return records.map(serializeAppointment)
}
