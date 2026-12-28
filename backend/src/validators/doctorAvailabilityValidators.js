import { DAY_TO_DB, SLOT_OPTIONS } from '../constants/scheduling.js'
import { isValidIsoDate, validateScheduleDay } from '../utils/scheduleSlots.js'

function pushError(errors, field, message) {
  errors.push({ field, message })
}

export function normalizeScheduleDaysInput(body = {}) {
  if (Array.isArray(body.scheduleDays)) {
    return body.scheduleDays.map((item) => ({
      dayOfWeek: DAY_TO_DB[String(item?.dayOfWeek ?? item?.day ?? '').trim()],
      isWorking: Boolean(item?.isWorking ?? item?.on),
      startTime: item?.startTime ?? item?.start ?? null,
      endTime: item?.endTime ?? item?.end ?? null,
      breakStart: item?.breakStart || null,
      breakEnd: item?.breakEnd || null,
    }))
  }

  if (body.week && typeof body.week === 'object') {
    return Object.entries(body.week).map(([dayKey, config]) => ({
      dayOfWeek: DAY_TO_DB[String(dayKey).trim()],
      isWorking: Boolean(config?.isWorking ?? config?.on),
      startTime: config?.startTime ?? config?.start ?? null,
      endTime: config?.endTime ?? config?.end ?? null,
      breakStart: config?.breakStart || null,
      breakEnd: config?.breakEnd || null,
    }))
  }

  return []
}

export function validateDoctorAvailabilityPayload(req) {
  const body = req.body || {}
  const errors = []
  const slotMinutes = Number(body.slotMinutes ?? 15)

  if (!SLOT_OPTIONS.includes(slotMinutes)) {
    pushError(errors, 'slotMinutes', `Slot duration must be one of ${SLOT_OPTIONS.join(', ')} minutes.`)
  }

  const days = normalizeScheduleDaysInput(body)
  if (!days.length) {
    pushError(errors, 'scheduleDays', 'Weekly schedule days are required.')
  } else {
    const seen = new Set()
    days.forEach((day, index) => {
      if (!day.dayOfWeek) {
        pushError(errors, `scheduleDays[${index}].dayOfWeek`, 'Invalid day of week.')
        return
      }
      if (seen.has(day.dayOfWeek)) {
        pushError(errors, `scheduleDays[${index}].dayOfWeek`, `Duplicate schedule entry for ${day.dayOfWeek}.`)
        return
      }
      seen.add(day.dayOfWeek)

      const dayError = validateScheduleDay(day, slotMinutes)
      if (dayError) {
        pushError(errors, `scheduleDays.${day.dayOfWeek}`, dayError)
      }
    })
  }

  return {
    valid: errors.length === 0,
    message: 'Validation failed',
    errors,
  }
}

export function validateDoctorLeavePayload(req) {
  const body = req.body || {}
  const errors = []
  const fromDate = String(body.fromDate ?? body.from ?? '').trim()
  const toDate = String(body.toDate ?? body.to ?? '').trim()
  const reason = String(body.reason ?? '').trim()

  if (!fromDate || !isValidIsoDate(fromDate)) {
    pushError(errors, 'fromDate', 'Enter a valid start date (YYYY-MM-DD).')
  }

  if (!toDate || !isValidIsoDate(toDate)) {
    pushError(errors, 'toDate', 'Enter a valid end date (YYYY-MM-DD).')
  }

  if (isValidIsoDate(fromDate) && isValidIsoDate(toDate) && toDate < fromDate) {
    pushError(errors, 'toDate', 'Leave end date must be on or after the start date.')
  }

  if (!reason) {
    pushError(errors, 'reason', 'Leave reason is required.')
  } else if (reason.length < 3 || reason.length > 200) {
    pushError(errors, 'reason', 'Leave reason must be between 3 and 200 characters.')
  }

  return {
    valid: errors.length === 0,
    message: 'Validation failed',
    errors,
  }
}

export function validateAvailableSlotsQuery(req) {
  const errors = []
  const { date, from, days } = req.query || {}

  if (date !== undefined && date !== '' && !isValidIsoDate(date)) {
    pushError(errors, 'date', 'Date must be in YYYY-MM-DD format.')
  }

  if (from !== undefined && from !== '' && !isValidIsoDate(from)) {
    pushError(errors, 'from', 'From date must be in YYYY-MM-DD format.')
  }

  if (days !== undefined && days !== '') {
    const n = Number(days)
    if (!Number.isInteger(n) || n < 1 || n > 14) {
      pushError(errors, 'days', 'Days must be a whole number between 1 and 14.')
    }
  }

  return {
    valid: errors.length === 0,
    message: 'Validation failed',
    errors,
  }
}
