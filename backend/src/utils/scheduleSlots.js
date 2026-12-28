import { DAY_ORDER } from '../constants/scheduling.js'

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export function isValidTimeHHmm(value) {
  return TIME_PATTERN.test(String(value ?? '').trim())
}

export function isValidIsoDate(value) {
  const raw = String(value ?? '').trim()
  if (!ISO_DATE_PATTERN.test(raw)) return false
  const date = new Date(`${raw}T00:00:00.000Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === raw
}

export function toMinutes(hhmm) {
  const match = TIME_PATTERN.exec(String(hhmm ?? '').trim())
  if (!match) return null
  return Number(match[1]) * 60 + Number(match[2])
}

export function fromMinutes(totalMinutes) {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.floor(Number(totalMinutes) || 0)))
  const hours = String(Math.floor(clamped / 60)).padStart(2, '0')
  const minutes = String(clamped % 60).padStart(2, '0')
  return `${hours}:${minutes}`
}

export function todayISO(referenceDate = new Date()) {
  const year = referenceDate.getFullYear()
  const month = String(referenceDate.getMonth() + 1).padStart(2, '0')
  const day = String(referenceDate.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function nowMinutes(referenceDate = new Date()) {
  return referenceDate.getHours() * 60 + referenceDate.getMinutes()
}

export function parseDateOnlyUTC(isoDate) {
  return new Date(`${String(isoDate).slice(0, 10)}T00:00:00.000Z`)
}

export function toDateOnlyISO(value) {
  if (!value) return ''
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toISOString().slice(0, 10)
}

export function addDaysISO(isoDate, deltaDays) {
  const date = parseDateOnlyUTC(isoDate)
  date.setUTCDate(date.getUTCDate() + deltaDays)
  return date.toISOString().slice(0, 10)
}

export function dayOfWeekFromISO(isoDate) {
  const date = parseDateOnlyUTC(isoDate)
  // JS getUTCDay(): 0 = Sun, 1 = Mon ... 6 = Sat
  const jsDay = date.getUTCDay()
  return DAY_ORDER[(jsDay + 6) % 7]
}

export function rangesOverlap(startA, endA, startB, endB) {
  return startA < endB && startB < endA
}

export function validateScheduleDay(day, slotMinutes) {
  if (!day || !day.isWorking) return null

  if (!isValidTimeHHmm(day.startTime) || !isValidTimeHHmm(day.endTime)) {
    return 'Enter valid start and end times in HH:mm format.'
  }

  const start = toMinutes(day.startTime)
  const end = toMinutes(day.endTime)

  if (end <= start) {
    return 'End time must be after start time.'
  }

  if (end - start < slotMinutes) {
    return `Working hours must be at least one ${slotMinutes}-minute slot.`
  }

  const hasBreakStart = Boolean(day.breakStart)
  const hasBreakEnd = Boolean(day.breakEnd)

  if (hasBreakStart || hasBreakEnd) {
    if (!hasBreakStart || !hasBreakEnd) {
      return 'Provide both breakStart and breakEnd, or leave both empty.'
    }
    if (!isValidTimeHHmm(day.breakStart) || !isValidTimeHHmm(day.breakEnd)) {
      return 'Enter valid break times in HH:mm format.'
    }
    const breakStart = toMinutes(day.breakStart)
    const breakEnd = toMinutes(day.breakEnd)
    if (breakEnd <= breakStart) {
      return 'Break end time must be after break start time.'
    }
    if (breakStart < start || breakEnd > end) {
      return 'Break time must fall within working hours.'
    }
  }

  return null
}

export function generateDaySlots(day, slotMinutes) {
  if (!day || !day.isWorking || validateScheduleDay(day, slotMinutes)) {
    return []
  }

  const start = toMinutes(day.startTime)
  const end = toMinutes(day.endTime)
  const breakStart = day.breakStart && day.breakEnd ? toMinutes(day.breakStart) : null
  const breakEnd = breakStart !== null ? toMinutes(day.breakEnd) : null
  const slots = []

  for (let t = start; t + slotMinutes <= end; t += slotMinutes) {
    if (breakStart !== null && rangesOverlap(t, t + slotMinutes, breakStart, breakEnd)) {
      continue
    }
    slots.push(t)
  }

  return slots
}

export function dayWorkingMinutes(day, slotMinutes) {
  if (!day || !day.isWorking || validateScheduleDay(day, slotMinutes)) {
    return 0
  }
  const start = toMinutes(day.startTime)
  const end = toMinutes(day.endTime)
  const breakDuration = day.breakStart && day.breakEnd
    ? toMinutes(day.breakEnd) - toMinutes(day.breakStart)
    : 0
  return Math.max(0, end - start - breakDuration)
}
