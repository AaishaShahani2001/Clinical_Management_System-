import {
  APPOINTMENT_CHANNEL_TO_DB,
  APPOINTMENT_STATUS_TO_DB,
  APPOINTMENT_TYPE_TO_DB,
  MAX_BOOKING_DAYS,
} from '../constants/scheduling.js'
import { addDaysISO, isValidIsoDate, isValidTimeHHmm, todayISO } from '../utils/scheduleSlots.js'

function pushError(errors, field, message) {
  errors.push({ field, message })
}

export function validateAppointmentCreatePayload(req) {
  const body = req.body || {}
  const errors = []

  const patientId = String(body.patientId ?? '').trim()
  const doctorId = String(body.doctorId ?? '').trim()
  const date = String(body.date ?? '').trim()
  const startTime = String(body.startTime ?? body.time ?? '').trim()
  const type = body.type !== undefined && body.type !== '' ? String(body.type).trim() : 'Consultation'
  const channel = body.channel !== undefined && body.channel !== '' ? String(body.channel).trim() : 'Walk-in'
  const reason = String(body.reason ?? '').trim()

  if (!patientId) {
    pushError(errors, 'patientId', 'Patient is required.')
  }

  if (!doctorId) {
    pushError(errors, 'doctorId', 'Please choose a doctor.')
  }

  if (!date || !isValidIsoDate(date)) {
    pushError(errors, 'date', 'Enter a valid appointment date (YYYY-MM-DD).')
  } else {
    const today = todayISO()
    const maxDate = addDaysISO(today, MAX_BOOKING_DAYS)
    if (date < today) {
      pushError(errors, 'date', 'Appointment date cannot be in the past.')
    } else if (date > maxDate) {
      pushError(errors, 'date', `Appointments can be booked at most ${MAX_BOOKING_DAYS} days ahead.`)
    }
  }

  if (!startTime || !isValidTimeHHmm(startTime)) {
    pushError(errors, 'startTime', 'Enter a valid start time in HH:mm format.')
  }

  if (!APPOINTMENT_TYPE_TO_DB[type]) {
    pushError(errors, 'type', 'Select a valid appointment type.')
  }

  if (!APPOINTMENT_CHANNEL_TO_DB[channel]) {
    pushError(errors, 'channel', 'Select a valid booking channel (Walk-in, Phone, or Online).')
  }

  if (!reason) {
    pushError(errors, 'reason', 'Describe the reason for the visit.')
  } else if (reason.length < 5 || reason.length > 200) {
    pushError(errors, 'reason', 'Reason must be between 5 and 200 characters.')
  }

  if (body.notes && String(body.notes).trim().length > 1000) {
    pushError(errors, 'notes', 'Notes cannot exceed 1000 characters.')
  }

  return {
    valid: errors.length === 0,
    message: 'Validation failed',
    errors,
  }
}

export function validateAppointmentListQuery(req) {
  const errors = []
  const { page, limit, date, from, to, status, range } = req.query || {}
  const allowedRanges = new Set(['today', 'week', 'upcoming', 'past', 'date', 'all'])

  if (page !== undefined && (!Number.isInteger(Number(page)) || Number(page) < 1)) {
    pushError(errors, 'page', 'Page must be a positive integer.')
  }

  if (limit !== undefined && (!Number.isInteger(Number(limit)) || Number(limit) < 1 || Number(limit) > 100)) {
    pushError(errors, 'limit', 'Limit must be between 1 and 100.')
  }

  if (range !== undefined && range !== '' && !allowedRanges.has(String(range).trim().toLowerCase())) {
    pushError(errors, 'range', 'Range must be one of: today, week, upcoming, past, date, all.')
  }

  if (date !== undefined && date !== '' && !isValidIsoDate(date)) {
    pushError(errors, 'date', 'Date must be in YYYY-MM-DD format.')
  }

  if (from !== undefined && from !== '' && !isValidIsoDate(from)) {
    pushError(errors, 'from', 'From date must be in YYYY-MM-DD format.')
  }

  if (to !== undefined && to !== '' && !isValidIsoDate(to)) {
    pushError(errors, 'to', 'To date must be in YYYY-MM-DD format.')
  }

  if (isValidIsoDate(from) && isValidIsoDate(to) && to < from) {
    pushError(errors, 'to', 'End date must be on or after start date.')
  }

  if (status !== undefined && status !== '' && String(status).toLowerCase() !== 'all') {
    const tokens = String(status).split(',').map((item) => item.trim()).filter(Boolean)
    const invalid = tokens.find((token) => !APPOINTMENT_STATUS_TO_DB[token])
    if (invalid) {
      pushError(errors, 'status', `Unsupported appointment status: ${invalid}.`)
    }
  }

  return {
    valid: errors.length === 0,
    message: 'Validation failed',
    errors,
  }
}

export function validateAppointmentScheduleQuery(req) {
  const errors = []
  const { date, from, to } = req.query || {}

  if (date !== undefined && date !== '' && !isValidIsoDate(date)) {
    pushError(errors, 'date', 'Date must be in YYYY-MM-DD format.')
  }

  if (from !== undefined && from !== '' && !isValidIsoDate(from)) {
    pushError(errors, 'from', 'From date must be in YYYY-MM-DD format.')
  }

  if (to !== undefined && to !== '' && !isValidIsoDate(to)) {
    pushError(errors, 'to', 'To date must be in YYYY-MM-DD format.')
  }

  if (isValidIsoDate(from) && isValidIsoDate(to) && to < from) {
    pushError(errors, 'to', 'End date must be on or after start date.')
  }

  return {
    valid: errors.length === 0,
    message: 'Validation failed',
    errors,
  }
}
