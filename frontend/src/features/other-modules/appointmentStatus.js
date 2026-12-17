/* Appointment domain helpers and status transition rules.

   Status flow:  Scheduled → Confirmed → Checked In → Completed
                 Scheduled / Confirmed → Cancelled (with a reason) or No Show (after the start time)

   The helpers here never change an appointment in place: they return a new object,
   so React state updates stay simple. */

import { APPOINTMENT_STATUSES } from './clinicData.js'
import { addDays, fromMinutes, nowMin, nowStamp, todayISO, toMinutes } from '../../utils/format.js'

export const APPT_STATUS = {
  Scheduled: { color: '#2563eb', bg: '#eff6ff' },
  Confirmed: { color: '#0891b2', bg: '#ecfeff' },
  'Checked In': { color: '#7c3aed', bg: '#f5f3ff' },
  Completed: { color: '#16a34a', bg: '#f0fdf4' },
  Cancelled: { color: '#64748b', bg: '#f1f5f9' },
  'No Show': { color: '#d97706', bg: '#fffbeb' },
}

export const CANCEL_REASONS = [
  'Patient requested cancellation',
  'Doctor unavailable',
  'Scheduling conflict',
  'Patient unwell or admitted',
  'Duplicate booking',
  'Other',
]

export const OPEN_STATUSES = ['Scheduled', 'Confirmed']

export function apptEnd(a) {
  return fromMinutes(toMinutes(a.time) + (a.duration || 15))
}

/* Has the appointment's start time passed? */
export function apptStarted(a) {
  return a.date < todayISO() || (a.date === todayISO() && toMinutes(a.time) <= nowMin())
}

/* Status history for the timeline. Older data has none, so it is worked out from the status. */
export function apptHistory(a) {
  if (a.history && a.history.length) return a.history
  const start = toMinutes(a.time)
  const at = (date, min) => `${date}T${fromMinutes(Math.max(0, Math.min(min, 23 * 60 + 59)))}`
  const h = [{ status: 'Scheduled', at: a.createdAt || at(addDays(a.date, -2), 16 * 60 + 15) }]
  const reached = (s) =>
    APPOINTMENT_STATUSES.indexOf(a.status) >= APPOINTMENT_STATUSES.indexOf(s) &&
    a.status !== 'Cancelled' &&
    a.status !== 'No Show'
  if (reached('Confirmed'))
    h.push({
      status: 'Confirmed',
      at: start - 40 >= 7 * 60 ? at(a.date, start - 40) : at(addDays(a.date, -1), 18 * 60),
    })
  if (reached('Checked In')) h.push({ status: 'Checked In', at: at(a.date, start - 10) })
  if (reached('Completed')) h.push({ status: 'Completed', at: at(a.date, start + (a.duration || 15)) })
  if (a.status === 'No Show') h.push({ status: 'No Show', at: at(a.date, start + (a.duration || 15)) })
  if (a.status === 'Cancelled')
    h.push({
      status: 'Cancelled',
      at: a.cancelledAt || at(a.date < todayISO() ? addDays(a.date, -1) : todayISO(), 10 * 60),
    })
  return h
}

/* True status before check-in: Confirmed only if it was actually confirmed, else Scheduled. */
export function previousBeforeCheckIn(a) {
  const before = apptHistory(a).filter((h) => h.status !== 'Checked In')
  return before.some((h) => h.status === 'Confirmed') ? 'Confirmed' : 'Scheduled'
}

/* Which status changes are allowed from here. */
export function apptNextActions(a) {
  if (OPEN_STATUSES.includes(a.status)) {
    return [
      a.status === 'Scheduled' && 'Confirmed',
      a.date === todayISO() && 'Checked In',
      apptStarted(a) && 'No Show',
      'Cancelled',
    ].filter(Boolean)
  }
  if (a.status === 'Checked In') return ['Completed', previousBeforeCheckIn(a)]
  return []
}

const APPT_ACTION = {
  Confirmed: { label: 'Confirm', variant: 'primary', icon: 'check', done: 'was confirmed' },
  'Checked In': { label: 'Check In', variant: 'primary', icon: 'check', done: 'was checked in' },
  Completed: { label: 'Mark Completed', variant: 'success', icon: 'checkCircle', done: 'was completed' },
  'No Show': { label: 'Mark No Show', variant: 'secondary', icon: '', done: 'was marked as no-show' },
  Cancelled: { label: 'Cancel', variant: 'danger', icon: 'x', done: 'was cancelled' },
}
const UNDO_CHECKIN = { label: 'Undo Check-in', variant: 'secondary', icon: 'rotate', done: 'is no longer checked in' }

/* Button label/style for moving appointment a to status next. */
export function apptAction(a, next) {
  return a.status === 'Checked In' && OPEN_STATUSES.includes(next) ? UNDO_CHECKIN : APPT_ACTION[next]
}

/* The appointment after moving it to `next` (not for cancelling — see withCancel). */
export function withStatus(a, next) {
  const undo = a.status === 'Checked In' && OPEN_STATUSES.includes(next)
  let history = apptHistory(a).slice()
  if (undo) {
    history = history.filter((h) => h.status !== 'Checked In')
    return { ...a, history, status: previousBeforeCheckIn(a) }
  }
  history.push({ status: next, at: nowStamp() })
  return { ...a, history, status: next }
}

/* The appointment after cancelling it. */
export function withCancel(a, reason, notes) {
  const cancelledAt = nowStamp()
  return {
    ...a,
    history: [...apptHistory(a), { status: 'Cancelled', at: cancelledAt }],
    status: 'Cancelled',
    cancelledAt,
    cancelReason: reason,
    cancelNotes: String(notes || '').trim(),
  }
}
