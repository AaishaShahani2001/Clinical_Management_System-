import { nowMinutes, toDateOnlyISO, toMinutes, todayISO } from './scheduleSlots.js'

export const OPEN_APPOINTMENT_STATUSES = ['SCHEDULED', 'CONFIRMED']

export const TERMINAL_APPOINTMENT_STATUSES = ['COMPLETED', 'CANCELLED', 'NO_SHOW']

export const LATE_CHANGE_MINUTES = 120

export const CANCEL_REASONS = [
  'Patient requested cancellation',
  'Doctor unavailable',
  'Scheduling conflict',
  'Patient unwell or admitted',
  'Duplicate booking',
  'Other',
]

export const RESCHEDULE_REASONS = [
  'Patient requested a new time',
  'Doctor unavailable',
  'Scheduling conflict',
  'Patient unwell',
  'Clinic schedule change',
  'Other',
]

export function isAppointmentStarted(appointment, referenceDate = new Date()) {
  const apptDate = toDateOnlyISO(appointment.date)
  const today = todayISO(referenceDate)
  if (apptDate < today) return true
  if (apptDate > today) return false
  return toMinutes(appointment.startTime) <= nowMinutes(referenceDate)
}

export function isLateAppointmentChange(appointment, referenceDate = new Date()) {
  const apptDate = toDateOnlyISO(appointment.date)
  const today = todayISO(referenceDate)
  if (apptDate !== today) return false
  const minutesUntil = toMinutes(appointment.startTime) - nowMinutes(referenceDate)
  return minutesUntil > 0 && minutesUntil <= LATE_CHANGE_MINUTES
}

export function previousStatusBeforeCheckIn(statusHistory = []) {
  const nonCheckIn = (statusHistory || []).filter((entry) => entry.status !== 'CHECKED_IN')
  return nonCheckIn.some((entry) => entry.status === 'CONFIRMED') ? 'CONFIRMED' : 'SCHEDULED'
}

export function getAllowedNextStatuses(appointment, statusHistory = [], referenceDate = new Date()) {
  const current = appointment.status
  const apptDate = toDateOnlyISO(appointment.date)
  const today = todayISO(referenceDate)

  if (OPEN_APPOINTMENT_STATUSES.includes(current)) {
    const allowed = []
    if (current === 'SCHEDULED') allowed.push('CONFIRMED')
    if (apptDate === today) allowed.push('CHECKED_IN')
    if (isAppointmentStarted(appointment, referenceDate)) allowed.push('NO_SHOW')
    allowed.push('CANCELLED')
    return allowed
  }

  if (current === 'CHECKED_IN') {
    return ['COMPLETED', previousStatusBeforeCheckIn(statusHistory)]
  }

  return []
}

export function validateStatusTransition(appointment, nextStatus, statusHistory = [], referenceDate = new Date()) {
  if (appointment.status === nextStatus) {
    return { allowed: false, reason: `Appointment is already ${nextStatus}.` }
  }

  if (TERMINAL_APPOINTMENT_STATUSES.includes(appointment.status)) {
    return {
      allowed: false,
      reason: `Appointments with status ${appointment.status} cannot be changed.`,
    }
  }

  const allowed = getAllowedNextStatuses(appointment, statusHistory, referenceDate)
  if (!allowed.includes(nextStatus)) {
    return {
      allowed: false,
      reason: `Cannot change appointment status from ${appointment.status} to ${nextStatus}.`,
    }
  }

  const isUndoCheckIn = appointment.status === 'CHECKED_IN' && OPEN_APPOINTMENT_STATUSES.includes(nextStatus)
  return { allowed: true, isUndoCheckIn }
}
