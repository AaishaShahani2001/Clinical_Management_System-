import prisma from '../config/database.js'
import { HTTP_STATUS } from '../constants/httpStatus.js'
import { ROLE_KEYS } from '../constants/roles.js'
import { DAY_ORDER, DAY_TO_CLIENT, MAX_BOOKING_DAYS, defaultScheduleDays } from '../constants/scheduling.js'
import {
  createDoctorLeave,
  deleteDoctorLeave,
  findDoctorActiveAppointmentsInRange,
  findDoctorLeaveById,
  findDoctorNonCancelledAppointmentsInDateRange,
  findDoctorNonCancelledAppointmentsOnDate,
  findOverlappingDoctorLeave,
  listDoctorLeaves,
  listScheduleDays,
  replaceDoctorSchedule,
} from '../repositories/doctorAvailabilityRepository.js'
import { resolveDoctor } from './doctorService.js'
import { createError } from '../utils/appError.js'
import { recordAdminChange } from '../utils/auditLog.js'
import {
  addDaysISO,
  dayOfWeekFromISO,
  dayWorkingMinutes,
  fromMinutes,
  generateDaySlots,
  nowMinutes,
  parseDateOnlyUTC,
  rangesOverlap,
  toDateOnlyISO,
  toMinutes,
  todayISO,
} from '../utils/scheduleSlots.js'
import { normalizeScheduleDaysInput } from '../validators/doctorAvailabilityValidators.js'

function ensureDoctorOwnershipIfDoctorRole(doctor, actor) {
  if (actor?.roleKey === ROLE_KEYS.DOCTOR && doctor.userId !== actor.numericId) {
    throw createError('You can only modify your own availability schedule.', HTTP_STATUS.FORBIDDEN)
  }
}

function normalizeDaysList(rawDays) {
  const map = new Map((rawDays || []).map((d) => [d.dayOfWeek, d]))
  const defaults = new Map(defaultScheduleDays().map((d) => [d.dayOfWeek, d]))

  return DAY_ORDER.map((dayOfWeek) => {
    const row = map.get(dayOfWeek) || defaults.get(dayOfWeek)
    return {
      dayOfWeek,
      dayKey: DAY_TO_CLIENT[dayOfWeek],
      isWorking: Boolean(row.isWorking),
      startTime: row.isWorking ? row.startTime || '' : '',
      endTime: row.isWorking ? row.endTime || '' : '',
      breakStart: row.isWorking && row.breakStart ? row.breakStart : '',
      breakEnd: row.isWorking && row.breakEnd ? row.breakEnd : '',
    }
  })
}

function serializeAvailability(doctor, scheduleDays, leaves) {
  const days = normalizeDaysList(scheduleDays)
  const slotMinutes = doctor.slotMinutes || 15
  const week = {}
  let totalMinutes = 0
  let weeklySlots = 0
  let workingDays = 0

  days.forEach((day) => {
    if (day.isWorking) workingDays += 1
    totalMinutes += dayWorkingMinutes(day, slotMinutes)
    const slots = generateDaySlots(day, slotMinutes)
    weeklySlots += slots.length
    week[day.dayKey] = {
      on: day.isWorking,
      start: day.startTime,
      end: day.endTime,
      breakStart: day.breakStart,
      breakEnd: day.breakEnd,
      slotCount: slots.length,
    }
  })

  const today = todayISO()
  const serializedLeaves = (leaves || []).map((leave) => {
    const fromDate = toDateOnlyISO(leave.fromDate)
    const toDate = toDateOnlyISO(leave.toDate)
    const state = today >= fromDate && today <= toDate ? 'now' : fromDate > today ? 'upcoming' : 'past'
    return {
      id: leave.id,
      fromDate,
      toDate,
      reason: leave.reason,
      state,
    }
  })

  return {
    doctorId: doctor.doctorCode,
    doctorNumericId: doctor.id,
    doctorName: doctor.user?.name || '',
    doctorStatus: doctor.status,
    slotMinutes,
    scheduleDays: days,
    week,
    leaves: serializedLeaves,
    summary: {
      workingDays,
      weeklyHours: Math.round((totalMinutes / 60) * 10) / 10,
      weeklySlots,
    },
  }
}

export async function getDoctorAvailability(doctorIdValue) {
  const doctor = await resolveDoctor(doctorIdValue)
  if (!doctor) {
    throw createError('Doctor not found.', HTTP_STATUS.NOT_FOUND)
  }

  const [scheduleDays, leaves] = await Promise.all([
    listScheduleDays(doctor.id),
    listDoctorLeaves(doctor.id),
  ])

  return serializeAvailability(doctor, scheduleDays, leaves)
}

export async function updateDoctorAvailability(doctorIdValue, payload, actor, context = {}) {
  const doctor = await resolveDoctor(doctorIdValue)
  if (!doctor) {
    throw createError('Doctor not found.', HTTP_STATUS.NOT_FOUND)
  }
  ensureDoctorOwnershipIfDoctorRole(doctor, actor)

  const slotMinutes = Number(payload.slotMinutes ?? doctor.slotMinutes ?? 15)
  const inputDays = normalizeScheduleDaysInput(payload)
  const byDay = new Map(inputDays.map((d) => [d.dayOfWeek, d]))
  const completeDays = DAY_ORDER.map((dayOfWeek) => {
    const existing = byDay.get(dayOfWeek)
    return existing || {
      dayOfWeek,
      isWorking: false,
      startTime: null,
      endTime: null,
      breakStart: null,
      breakEnd: null,
    }
  })

  const turnedOffWeekdays = new Set(completeDays.filter((d) => !d.isWorking).map((d) => d.dayOfWeek))
  const today = todayISO()
  const futureAppointments = await findDoctorActiveAppointmentsInRange(doctor.id, parseDateOnlyUTC(today), null)
  const conflictingAppointments = futureAppointments
    .filter((appt) => turnedOffWeekdays.has(dayOfWeekFromISO(toDateOnlyISO(appt.date))))
    .map((appt) => ({
      id: appt.appointmentCode,
      date: toDateOnlyISO(appt.date),
      startTime: appt.startTime,
      patientName: `${appt.patient.firstName} ${appt.patient.lastName}`.trim(),
      status: appt.status,
    }))

  const updated = await prisma.$transaction(async (tx) => {
    const savedDays = await replaceDoctorSchedule(doctor.id, slotMinutes, completeDays, tx)
    const leaves = await listDoctorLeaves(doctor.id, tx)

    await recordAdminChange({
      actor,
      context,
      action: 'Updated doctor availability',
      module: 'Doctor Management',
      entityType: 'DoctorSchedule',
      entityId: doctor.doctorCode,
      description: `${actor.name} updated weekly availability for ${doctor.doctorCode} (${slotMinutes}m slots).`,
      newValues: {
        slotMinutes,
        workingDays: completeDays.filter((d) => d.isWorking).map((d) => d.dayOfWeek),
      },
      tx,
    })

    return { savedDays, leaves }
  })

  return {
    availability: serializeAvailability({ ...doctor, slotMinutes }, updated.savedDays, updated.leaves),
    conflictingAppointments,
  }
}

export async function getDoctorLeavesList(doctorIdValue) {
  const doctor = await resolveDoctor(doctorIdValue)
  if (!doctor) {
    throw createError('Doctor not found.', HTTP_STATUS.NOT_FOUND)
  }

  const leaves = await listDoctorLeaves(doctor.id)
  const today = todayISO()
  return leaves.map((leave) => {
    const fromDate = toDateOnlyISO(leave.fromDate)
    const toDate = toDateOnlyISO(leave.toDate)
    return {
      id: leave.id,
      fromDate,
      toDate,
      reason: leave.reason,
      state: today >= fromDate && today <= toDate ? 'now' : fromDate > today ? 'upcoming' : 'past',
    }
  })
}

export async function addDoctorLeave(doctorIdValue, payload, actor, context = {}) {
  const doctor = await resolveDoctor(doctorIdValue)
  if (!doctor) {
    throw createError('Doctor not found.', HTTP_STATUS.NOT_FOUND)
  }
  ensureDoctorOwnershipIfDoctorRole(doctor, actor)

  const fromIso = String(payload.fromDate ?? payload.from).slice(0, 10)
  const toIso = String(payload.toDate ?? payload.to).slice(0, 10)
  const fromDate = parseDateOnlyUTC(fromIso)
  const toDate = parseDateOnlyUTC(toIso)
  const reason = String(payload.reason).trim()

  const result = await prisma.$transaction(async (tx) => {
    const overlapping = await findOverlappingDoctorLeave(doctor.id, fromDate, toDate, tx)
    if (overlapping) {
      throw createError(
        `This doctor already has leave scheduled between ${toDateOnlyISO(overlapping.fromDate)} and ${toDateOnlyISO(overlapping.toDate)}.`,
        HTTP_STATUS.CONFLICT,
      )
    }

    const conflicts = await findDoctorActiveAppointmentsInRange(doctor.id, fromDate, toDate, tx)
    const leave = await createDoctorLeave({ doctorId: doctor.id, fromDate, toDate, reason }, tx)

    await recordAdminChange({
      actor,
      context,
      action: 'Added doctor leave',
      module: 'Doctor Management',
      entityType: 'DoctorLeave',
      entityId: `${doctor.doctorCode}:${leave.id}`,
      description: `${actor.name} scheduled leave for ${doctor.doctorCode} (${fromIso} to ${toIso}).`,
      newValues: { fromDate: fromIso, toDate: toIso, reason },
      tx,
    })

    return {
      leave: {
        id: leave.id,
        fromDate: fromIso,
        toDate: toIso,
        reason: leave.reason,
      },
      conflictingAppointments: conflicts.map((appt) => ({
        id: appt.appointmentCode,
        date: toDateOnlyISO(appt.date),
        startTime: appt.startTime,
        patientName: `${appt.patient.firstName} ${appt.patient.lastName}`.trim(),
        status: appt.status,
      })),
    }
  })

  return result
}

export async function removeDoctorLeave(doctorIdValue, leaveIdValue, actor, context = {}) {
  const doctor = await resolveDoctor(doctorIdValue)
  if (!doctor) {
    throw createError('Doctor not found.', HTTP_STATUS.NOT_FOUND)
  }
  ensureDoctorOwnershipIfDoctorRole(doctor, actor)

  const leaveId = Number(leaveIdValue)
  if (!Number.isInteger(leaveId) || leaveId <= 0) {
    throw createError('Leave record not found.', HTTP_STATUS.NOT_FOUND)
  }

  const leave = await findDoctorLeaveById(leaveId)
  if (!leave || leave.doctorId !== doctor.id) {
    throw createError('Leave record not found.', HTTP_STATUS.NOT_FOUND)
  }

  await prisma.$transaction(async (tx) => {
    await deleteDoctorLeave(leave.id, tx)
    await recordAdminChange({
      actor,
      context,
      action: 'Removed doctor leave',
      module: 'Doctor Management',
      entityType: 'DoctorLeave',
      entityId: `${doctor.doctorCode}:${leave.id}`,
      description: `${actor.name} removed leave (${toDateOnlyISO(leave.fromDate)} to ${toDateOnlyISO(leave.toDate)}) for ${doctor.doctorCode}.`,
      oldValues: {
        fromDate: toDateOnlyISO(leave.fromDate),
        toDate: toDateOnlyISO(leave.toDate),
        reason: leave.reason,
      },
      tx,
    })
  })

  return { id: leave.id, deleted: true }
}

export function buildDayAvailabilityPayload({ doctor, dateIso, scheduleDays, leaves, appointments, today, currentMin }) {
  const slotMinutes = doctor.slotMinutes || 15
  if (doctor.status !== 'ACTIVE') {
    return {
      date: dateIso,
      state: 'inactive',
      slotMinutes,
      leave: null,
      freeCount: 0,
      slots: [],
    }
  }

  const leave = (leaves || []).find((item) => {
    const f = toDateOnlyISO(item.fromDate)
    const t = toDateOnlyISO(item.toDate)
    return dateIso >= f && dateIso <= t
  })

  if (leave) {
    return {
      date: dateIso,
      state: 'leave',
      slotMinutes,
      leave: {
        id: leave.id,
        fromDate: toDateOnlyISO(leave.fromDate),
        toDate: toDateOnlyISO(leave.toDate),
        reason: leave.reason,
      },
      freeCount: 0,
      slots: [],
    }
  }

  const weekday = dayOfWeekFromISO(dateIso)
  const days = normalizeDaysList(scheduleDays)
  const dayConfig = days.find((d) => d.dayOfWeek === weekday)
  const starts = generateDaySlots(dayConfig, slotMinutes)

  if (!starts.length) {
    return {
      date: dateIso,
      state: 'off',
      slotMinutes,
      leave: null,
      freeCount: 0,
      slots: [],
    }
  }

  const slots = starts.map((startMin) => {
    const endMin = startMin + slotMinutes
    const booked = (appointments || []).some((appt) => {
      const apptStart = toMinutes(appt.startTime)
      const apptEnd = apptStart + (appt.durationMinutes || slotMinutes)
      return rangesOverlap(startMin, endMin, apptStart, apptEnd)
    })
    const past = dateIso < today || (dateIso === today && startMin <= currentMin)
    return {
      time: fromMinutes(startMin),
      endTime: fromMinutes(endMin),
      booked,
      past,
      free: !booked && !past,
    }
  })

  return {
    date: dateIso,
    state: 'open',
    slotMinutes,
    leave: null,
    freeCount: slots.filter((s) => s.free).length,
    slots,
  }
}

export async function getDoctorAvailableSlots(doctorIdValue, query = {}) {
  const doctor = await resolveDoctor(doctorIdValue)
  if (!doctor) {
    throw createError('Doctor not found.', HTTP_STATUS.NOT_FOUND)
  }

  const today = todayISO()
  const currentMin = nowMinutes()
  const excludeAppointmentId = query.excludeAppointmentId ? Number(query.excludeAppointmentId) : null
  const [scheduleDays, leaves] = await Promise.all([
    listScheduleDays(doctor.id),
    listDoctorLeaves(doctor.id),
  ])

  if (query.from && query.days) {
    const daysCount = Math.min(14, Math.max(1, Number(query.days) || 7))
    const startIso = String(query.from).slice(0, 10)
    const endIso = addDaysISO(startIso, daysCount - 1)
    const appointments = await findDoctorNonCancelledAppointmentsInDateRange(
      doctor.id,
      parseDateOnlyUTC(startIso),
      parseDateOnlyUTC(endIso),
      Number.isInteger(excludeAppointmentId) ? excludeAppointmentId : null,
    )

    const byDate = new Map()
    appointments.forEach((appt) => {
      const key = toDateOnlyISO(appt.date)
      if (!byDate.has(key)) byDate.set(key, [])
      byDate.get(key).push(appt)
    })

    const days = []
    for (let i = 0; i < daysCount; i += 1) {
      const d = addDaysISO(startIso, i)
      days.push(
        buildDayAvailabilityPayload({
          doctor,
          dateIso: d,
          scheduleDays,
          leaves,
          appointments: byDate.get(d) || [],
          today,
          currentMin,
        }),
      )
    }

    return {
      doctorId: doctor.doctorCode,
      doctorName: doctor.user?.name || '',
      specialization: doctor.specialization?.name || '',
      slotMinutes: doctor.slotMinutes,
      from: startIso,
      to: endIso,
      days,
    }
  }

  const dateIso = String(query.date || today).slice(0, 10)
  const appointments = await findDoctorNonCancelledAppointmentsOnDate(
    doctor.id,
    parseDateOnlyUTC(dateIso),
    Number.isInteger(excludeAppointmentId) ? excludeAppointmentId : null,
  )

  return {
    doctorId: doctor.doctorCode,
    doctorName: doctor.user?.name || '',
    specialization: doctor.specialization?.name || '',
    ...buildDayAvailabilityPayload({
      doctor,
      dateIso,
      scheduleDays,
      leaves,
      appointments,
      today,
      currentMin,
    }),
  }
}

export async function getDoctorNextAvailableSlot(doctorIdValue, query = {}) {
  const doctor = await resolveDoctor(doctorIdValue)
  if (!doctor) {
    throw createError('Doctor not found.', HTTP_STATUS.NOT_FOUND)
  }

  const today = todayISO()
  const currentMin = nowMinutes()
  const fromIso = query.from && String(query.from).slice(0, 10) >= today ? String(query.from).slice(0, 10) : today
  const lastIso = addDaysISO(today, MAX_BOOKING_DAYS)

  if (doctor.status !== 'ACTIVE' || fromIso > lastIso) {
    return { doctorId: doctor.doctorCode, nextSlot: null }
  }

  const [scheduleDays, leaves, appointments] = await Promise.all([
    listScheduleDays(doctor.id),
    listDoctorLeaves(doctor.id),
    findDoctorNonCancelledAppointmentsInDateRange(
      doctor.id,
      parseDateOnlyUTC(fromIso),
      parseDateOnlyUTC(lastIso),
    ),
  ])

  const byDate = new Map()
  appointments.forEach((appt) => {
    const key = toDateOnlyISO(appt.date)
    if (!byDate.has(key)) byDate.set(key, [])
    byDate.get(key).push(appt)
  })

  for (let d = fromIso; d <= lastIso; d = addDaysISO(d, 1)) {
    const dayInfo = buildDayAvailabilityPayload({
      doctor,
      dateIso: d,
      scheduleDays,
      leaves,
      appointments: byDate.get(d) || [],
      today,
      currentMin,
    })
    const firstFree = dayInfo.slots.find((slot) => slot.free)
    if (firstFree) {
      return {
        doctorId: doctor.doctorCode,
        nextSlot: {
          date: d,
          time: firstFree.time,
          endTime: firstFree.endTime,
          slotMinutes: doctor.slotMinutes,
        },
      }
    }
  }

  return { doctorId: doctor.doctorCode, nextSlot: null }
}
