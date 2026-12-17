/* Appointment Rescheduling & Cancellation — Oshani
   Opens on the Reschedule tab; ?mode=cancel opens the Cancel tab. */

import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import Button from '../../../components/common/Button.jsx'
import EmptyState from '../../../components/common/EmptyState.jsx'
import Select from '../../../components/common/Select.jsx'
import Textarea from '../../../components/common/Textarea.jsx'
import AppointmentStatusBadge from '../../../components/project-specific/AppointmentStatusBadge.jsx'
import ClinicPage from '../../../components/project-specific/ClinicPage.jsx'
import Icon from '../../../components/project-specific/Icon.jsx'
import LinkButton from '../../../components/project-specific/LinkButton.jsx'
import {
  APPT_STATUS,
  CANCEL_REASONS,
  OPEN_STATUSES,
  apptEnd,
  apptHistory,
  apptStarted,
  withCancel,
} from '../../../features/other-modules/appointmentStatus.js'
import { defaultSchedule, loadData, saveData, scheduleSlots } from '../../../features/other-modules/clinicData.js'
import useAppointmentPaths from '../../../hooks/useAppointmentPaths.js'
import {
  DAY_NAMES,
  addDays,
  dayKey,
  formatDate,
  formatPhone,
  formatStamp,
  formatTime,
  fromMinutes,
  initials,
  nowMin,
  nowStamp,
  toMinutes,
  todayISO,
} from '../../../utils/format.js'
import { showToast } from '../../../utils/showToast.jsx'
import './RescheduleCancel.css'

const MAX_DAYS = 60 // how far ahead an appointment can be moved
const LATE_MINUTES = 120
const RESCHEDULE_REASONS = [
  'Patient requested a new time',
  'Doctor unavailable',
  'Scheduling conflict',
  'Patient unwell',
  'Clinic schedule change',
  'Other',
]
const docName = (d) => (d ? `${d.title} ${d.fullName}` : 'Removed doctor')
const daysBetween = (a, b) => Math.round((new Date(`${b}T00:00:00`) - new Date(`${a}T00:00:00`)) / 86400000)
const fmt = (iso, opts) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', opts)
const byTime = (list) => [...list].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))

/* Finds the appointment, then renders the form for it (a new form for each appointment). */
export default function RescheduleCancel() {
  const { appointmentId } = useParams()
  const paths = useAppointmentPaths()
  const [appointments] = useState(() => loadData('appointments'))
  const appt = appointments.find((a) => a.id === appointmentId)

  if (!appt) {
    return (
      <ClinicPage
        scope="page-reschedule"
        crumbs={[{ label: 'Appointments', to: paths.list }, { label: 'Reschedule & Cancel' }]}
        title="Reschedule or Cancel Appointment"
      >
        <EmptyState
          variant="no-results"
          title={`Appointment "${appointmentId}" was not found`}
          description="It may have been removed. Go back to the list to find another appointment."
          action={
            <LinkButton icon={<Icon name="arrowLeft" />} to={paths.list}>
              Back to Appointment List
            </LinkButton>
          }
        />
      </ClinicPage>
    )
  }
  return <RescheduleForm key={appt.id} appt={appt} appointments={appointments} />
}

function RescheduleForm({ appt, appointments }) {
  const navigate = useNavigate()
  const paths = useAppointmentPaths()
  const [params, setParams] = useSearchParams()
  const [doctors] = useState(() => loadData('doctors'))
  const [schedules] = useState(() => loadData('schedules'))
  const today = todayISO()
  const lastDate = addDays(today, MAX_DAYS)
  const detailsUrl = paths.details(appt.id)
  const docById = (id) => doctors.find((d) => d.id === id)
  const schedOf = (id) => schedules[id] || defaultSchedule()
  const activeDocs = doctors.filter((d) => d.status === 'Active')

  const canChange = OPEN_STATUSES.includes(appt.status)
  const minutesUntil = appt.date === today ? toMinutes(appt.time) - nowMin() : null
  const isLate = minutesUntil !== null && minutesUntil > 0 && minutesUntil <= LATE_MINUTES
  const mode = params.get('mode') === 'cancel' ? 'cancel' : 'reschedule'
  const setMode = (m) => setParams(m === 'cancel' ? { mode: 'cancel' } : {}, { replace: true })

  /* ---------- Slots for a doctor on a date ---------- */
  const dayInfo = (docId, date, list = appointments) => {
    const sch = schedOf(docId)
    const leave = sch.leaves.find((l) => date >= l.from && date <= l.to)
    if (leave) return { state: 'leave', leave, slots: [], free: 0 }
    const starts = scheduleSlots(sch.week[dayKey(date)], sch.slotMinutes)
    if (!starts.length) return { state: 'off', slots: [], free: 0 }
    const others = list.filter(
      (x) => x.doctorId === docId && x.date === date && x.id !== appt.id && x.status !== 'Cancelled',
    )
    const now = nowMin()
    const slots = starts.map((t) => {
      const booked = others.some(
        (o) => toMinutes(o.time) < t + sch.slotMinutes && t < toMinutes(o.time) + (o.duration || 15),
      )
      const past = date < today || (date === today && t <= now)
      const current = docId === appt.doctorId && date === appt.date && fromMinutes(t) === appt.time
      return { time: fromMinutes(t), booked, past, current, free: !booked && !past && !current }
    })
    return { state: 'open', slots, free: slots.filter((s) => s.free).length }
  }
  const firstOpenDate = (docId, from) => {
    for (let d = from < today ? today : from; d <= lastDate; d = addDays(d, 1)) {
      if (dayInfo(docId, d).free > 0) return d
    }
    return from < today ? today : from
  }
  const weekOf = (date) => addDays(today, Math.floor(daysBetween(today, date) / 7) * 7)

  /* ---------- Reschedule state ---------- */
  const [pick, setPick] = useState(() => {
    const cur = docById(appt.doctorId)
    const sameSpec = cur && activeDocs.find((d) => d.specialization === cur.specialization)
    const doctorId = (cur && cur.status === 'Active' ? cur : sameSpec || activeDocs[0] || {}).id || null
    const date = doctorId ? firstOpenDate(doctorId, appt.date) : today
    return { doctorId, date, time: null, windowStart: weekOf(date) }
  })
  const [rsReason, setRsReason] = useState('')
  const [rsNotes, setRsNotes] = useState('')
  const [cReason, setCReason] = useState('')
  const [cNotes, setCNotes] = useState('')
  const [notify, setNotify] = useState(true)
  const [err, setErr] = useState({})
  const clearErr = (...keys) =>
    setErr((e) => {
      const n = { ...e }
      keys.forEach((k) => {
        n[k] = false
      })
      return n
    })

  const chooseDoctor = (id) => {
    let { date } = pick
    if (dayInfo(id, date).free === 0) date = firstOpenDate(id, date)
    setPick({ doctorId: id, date, time: null, windowStart: weekOf(date) })
  }

  /* ---------- Save ---------- */
  const confirmReschedule = () => {
    const noSlot = !pick.time
    const noReason = !rsReason
    const needNote = rsReason === 'Other' && rsNotes.trim().length < 3
    setErr({ slot: noSlot, rsReason: noReason, rsNotes: needNote })
    if (noSlot || noReason || needNote) {
      document.getElementById(noSlot ? 'slots' : 'rsReason')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }

    // Someone may have booked the slot in another tab since the page loaded.
    const latest = loadData('appointments')
    const fresh = latest.find((a) => a.id === appt.id)
    const slot = dayInfo(pick.doctorId, pick.date, latest).slots.find((s) => s.time === pick.time)
    if (!fresh || !OPEN_STATUSES.includes(fresh.status) || !slot || !slot.free) {
      showToast('That time slot is no longer free. Please pick another one.', 'error')
      setPick((p) => ({ ...p, time: null }))
      return
    }

    // Prevent double-booking the same patient at an overlapping time on the new date
    const len = schedOf(pick.doctorId).slotMinutes
    const t = toMinutes(pick.time)
    const samePatient = (a) =>
      a.id !== appt.id &&
      a.status !== 'Cancelled' &&
      a.date === pick.date &&
      ((fresh.patientId && a.patientId === fresh.patientId) ||
        (fresh.phone && a.phone === fresh.phone && a.patientName.toLowerCase() === fresh.patientName.toLowerCase()))
    const clash = latest.find(
      (a) => samePatient(a) && toMinutes(a.time) < t + len && t < toMinutes(a.time) + (a.duration || 15),
    )
    if (clash) {
      showToast(
        `${fresh.patientName} already has ${clash.id} at ${formatTime(clash.time)} on ${formatDate(pick.date)}.`,
        'error',
      )
      return
    }

    const from = { date: fresh.date, time: fresh.time, doctorId: fresh.doctorId }
    const to = { date: pick.date, time: pick.time, doctorId: pick.doctorId }
    const at = nowStamp()
    const newDoc = to.doctorId !== from.doctorId ? ` · ${docName(docById(to.doctorId))}` : ''
    // Back to Scheduled: the patient has to confirm the new time.
    const history = apptHistory(fresh).filter((h) => h.status !== 'Confirmed' && h.status !== 'Checked In')
    history.push({
      status: 'Rescheduled',
      at,
      note: `${formatStamp(`${from.date}T${from.time}`)} → ${formatStamp(`${to.date}T${to.time}`)}${newDoc}`,
    })
    const moved = {
      ...fresh,
      ...to,
      history,
      reschedules: [
        ...(fresh.reschedules || []),
        { at, from, to, reason: rsReason, notes: rsNotes.trim(), late: isLate, notified: notify },
      ],
      duration: schedOf(to.doctorId).slotMinutes,
      status: 'Scheduled',
    }
    saveData(
      'appointments',
      latest.map((a) => (a.id === appt.id ? moved : a)),
    )
    showToast(
      `${appt.patientName}'s appointment moved to ${formatDate(to.date)} at ${formatTime(to.time)}${notify ? ' · SMS sent' : ''}`,
      'success',
    )
    navigate(detailsUrl)
  }

  const confirmCancel = () => {
    const needNote = cReason === 'Other' && cNotes.trim().length < 3
    setErr({ cReason: !cReason, cNotes: needNote })
    if (!cReason || needNote) return
    const latest = loadData('appointments')
    saveData(
      'appointments',
      latest.map((a) => {
        if (a.id !== appt.id) return a
        const c = withCancel(a, cReason, cNotes)
        return isLate ? { ...c, lateCancel: true } : c
      }),
    )
    showToast(`${appt.patientName}'s appointment was cancelled${notify ? ' · SMS sent' : ''}`, 'success')
    navigate(detailsUrl)
  }

  /* ---------- Pieces ---------- */
  const curDoc = docById(appt.doctorId)
  const pickable = byTime(appointments).filter(
    (a) => a.id === appt.id || (a.date >= today && OPEN_STATUSES.includes(a.status)),
  )

  const pageProps = {
    scope: 'page-reschedule',
    crumbs: [
      { label: 'Appointments', to: paths.list },
      { label: appt.id, to: detailsUrl },
      { label: 'Reschedule & Cancel' },
    ],
    title: 'Reschedule or Cancel Appointment',
    subtitle: 'Move an appointment to a new date and time, or cancel it with a reason.',
    actions: (
      <Select
        id="apptPicker"
        label="Appointment"
        className="picker"
        value={appt.id}
        onChange={(value) => navigate(`${paths.reschedule(value)}${mode === 'cancel' ? '?mode=cancel' : ''}`)}
        options={pickable.map((a) => ({
          value: a.id,
          label: `${a.id} · ${a.patientName} · ${formatDate(a.date)}, ${formatTime(a.time)}`,
        }))}
      />
    ),
  }

  const currentCard = (
    <>
      {/* Current appointment */}
      <section className="card current-card">
        <div>
          <div className="avatar">{initials(appt.patientName)}</div>
          <div className="min-w-0">
            <div className="cur-value name">{appt.patientName}</div>
            <div className="person-sub">
              {appt.patientId} · {formatPhone(appt.phone)}
            </div>
          </div>
        </div>
        <div>
          <div className="cur-icon">
            <Icon name="stethoscope" />
          </div>
          <div className="min-w-0">
            <div className="cur-label">Doctor</div>
            <div className="cur-value">{docName(curDoc)}</div>
            <div className="person-sub">
              {curDoc ? `${curDoc.specialization}${curDoc.room ? ` • ${curDoc.room}` : ''}` : '—'}
            </div>
          </div>
        </div>
        <div>
          <div className="cur-icon">
            <Icon name="calendar" />
          </div>
          <div className="min-w-0">
            <div className="cur-label">Current Date &amp; Time</div>
            <div className="cur-value">{formatDate(appt.date)}</div>
            <div className="person-sub">
              {formatTime(appt.time)} – {formatTime(apptEnd(appt))}
            </div>
          </div>
        </div>
        <div className="cur-status">
          <AppointmentStatusBadge status={appt.status} />
          <span className="person-sub">{appt.type}</span>
        </div>
      </section>
    </>
  )

  /* Locked: only Scheduled or Confirmed can be changed */
  if (!canChange) {
    return (
      <ClinicPage {...pageProps}>
        {currentCard}
        <div className="notice locked">
          <h2>This appointment is {appt.status.toLowerCase()}</h2>
          <p>
            Only Scheduled or Confirmed appointments can be rescheduled or cancelled.
            <br />
            Pick another appointment above, or open the details page.
          </p>
          <LinkButton variant="secondary" to={detailsUrl}>
            View Appointment Details
          </LinkButton>
        </div>
      </ClinicPage>
    )
  }

  /* ---------- Reschedule panel data ---------- */
  const chosen = docById(pick.doctorId)
  let hint = { text: 'No active doctors available.', warn: false }
  if (chosen) {
    if (curDoc && curDoc.status !== 'Active' && chosen.id !== curDoc.id)
      hint = {
        text: `${docName(curDoc)} is ${curDoc.status.toLowerCase()}, so another ${curDoc.specialization} doctor was suggested.`,
        warn: true,
      }
    else if (curDoc && chosen.specialization !== curDoc.specialization)
      hint = { text: `Different specialization from the original doctor (${curDoc.specialization}).`, warn: true }
    else
      hint = {
        text: `${chosen.specialization}${chosen.room ? ` • ${chosen.room}` : ''} · ${schedOf(chosen.id).slotMinutes}-minute slots`,
        warn: false,
      }
  }
  const specs = [...new Set(activeDocs.map((d) => d.specialization))].sort()
  const days = Array.from({ length: 7 }, (_, i) => addDays(pick.windowStart, i))
  const histColors = { Rescheduled: '#d97706' }

  const notifyRow = (
    <label className="check-row">
      <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
      <span>
        <strong>Notify patient by SMS</strong>
        <span>{formatPhone(appt.phone)}</span>
      </span>
    </label>
  )

  return (
    <ClinicPage {...pageProps}>
      {currentCard}

      {/* Warning when the start time is close or has passed */}
      {isLate && (
        <div className="notice warn">
          <Icon name="alert" size={18} />
          <div>
            <strong>Starts in {minutesUntil} minutes.</strong> Changing or cancelling now is recorded as a late change.
          </div>
        </div>
      )}
      {!isLate && apptStarted(appt) && (
        <div className="notice info">
          <Icon name="clock" size={18} />
          <div>
            <strong>The appointment time has passed.</strong> Move it to a new time, cancel it, or mark it as No Show on
            the{' '}
            <Link to={detailsUrl} className="link">
              details page
            </Link>
            .
          </div>
        </div>
      )}

      <div className="rc-layout">
        <div className="rc-main">
          {/* Reschedule / Cancel switch */}
          <div className="mode-tabs" role="tablist">
            <button
              type="button"
              className={`mode-tab ${mode === 'reschedule' ? 'active' : ''}`}
              role="tab"
              aria-selected={mode === 'reschedule'}
              onClick={() => setMode('reschedule')}
            >
              <Icon name="calendarClock" /> Reschedule
            </button>
            <button
              type="button"
              className={`mode-tab danger ${mode === 'cancel' ? 'active' : ''}`}
              role="tab"
              aria-selected={mode === 'cancel'}
              onClick={() => setMode('cancel')}
            >
              <Icon name="x" /> Cancel Appointment
            </button>
          </div>

          {/* Reschedule */}
          <section className="card" hidden={mode !== 'reschedule'}>
            <div className="card-head">
              <div className="card-head-icon">
                <Icon name="calendarClock" />
              </div>
              <div>
                <h2 className="card-title">Choose a New Date &amp; Time</h2>
                <p className="card-sub">Only free slots inside the doctor&apos;s working hours can be picked</p>
              </div>
            </div>
            <div className="card-body">
              <Select
                id="doctorSel"
                label="Doctor"
                required
                className="doctor-field"
                value={pick.doctorId || ''}
                onChange={chooseDoctor}
                options={specs.flatMap((s) =>
                  activeDocs
                    .filter((d) => d.specialization === s)
                    .map((d) => ({
                      value: d.id,
                      label: `${docName(d)} — ${s}${d.id === appt.doctorId ? ' (current doctor)' : ''}`,
                    })),
                )}
              />
              <p className={`doctor-hint ${hint.warn ? 'warn' : ''}`}>{hint.text}</p>

              <div className="block-head">
                <h3>Select Date</h3>
                <div className="week-nav">
                  <span>
                    {fmt(days[0], { day: 'numeric', month: 'short' })} –{' '}
                    {fmt(days[6], { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                  <Button
                    variant="secondary"
                    className="icon-only"
                    icon={<Icon name="chevronLeft" />}
                    aria-label="Previous week"
                    title="Previous week"
                    disabled={pick.windowStart <= today}
                    onClick={() => setPick((p) => ({ ...p, windowStart: addDays(p.windowStart, -7) }))}
                  />
                  <Button
                    variant="secondary"
                    className="icon-only"
                    icon={<Icon name="chevronRight" />}
                    aria-label="Next week"
                    title="Next week"
                    disabled={addDays(pick.windowStart, 7) > lastDate}
                    onClick={() => setPick((p) => ({ ...p, windowStart: addDays(p.windowStart, 7) }))}
                  />
                </div>
              </div>
              <div className="date-strip">
                {days.map((d) => {
                  const info = pick.doctorId && d <= lastDate ? dayInfo(pick.doctorId, d) : { state: 'off', free: 0 }
                  let tag = <span className="dp-free">{info.free} free</span>
                  if (d > lastDate) tag = <span className="dp-free none">Too far</span>
                  else if (info.state === 'leave') tag = <span className="dp-free leave">On leave</span>
                  else if (info.state === 'off') tag = <span className="dp-free none">Not working</span>
                  else if (!info.free) tag = <span className="dp-free none">Full</span>
                  return (
                    <button
                      type="button"
                      key={d}
                      className={`date-pill ${d === pick.date ? 'selected' : ''} ${d === today ? 'today' : ''}`}
                      disabled={!info.free}
                      onClick={() => setPick((p) => ({ ...p, date: d, time: null }))}
                    >
                      <span className="dp-day">{fmt(d, { weekday: 'short' })}</span>
                      <span className="dp-num">{fmt(d, { day: 'numeric' })}</span>
                      <span className="dp-month">{fmt(d, { month: 'short' })}</span>
                      {tag}
                    </button>
                  )
                })}
              </div>

              <div className="block-head">
                <h3>Available Time Slots · {fmt(pick.date, { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
                <div className="slot-legend">
                  <span>
                    <i className="lg free" /> Available
                  </span>
                  <span>
                    <i className="lg selected" /> Selected
                  </span>
                  <span>
                    <i className="lg current" /> Current time
                  </span>
                  <span>
                    <i className="lg booked" /> Booked
                  </span>
                </div>
              </div>
              <div id="slots">
                <Slots
                  doctor={chosen}
                  info={chosen ? dayInfo(chosen.id, pick.date) : null}
                  date={pick.date}
                  picked={pick.time}
                  onPick={(time) => {
                    setPick((p) => ({ ...p, time }))
                    clearErr('slot')
                  }}
                />
              </div>
              {err.slot && <p className="error-text">Please pick a new time slot</p>}

              <div className="form-row">
                <Select
                  label="Reason for Rescheduling"
                  required
                  error={err.rsReason && 'Please choose a reason'}
                  id="rsReason"
                  value={rsReason}
                  onChange={(value) => {
                    setRsReason(value)
                    clearErr('rsReason')
                  }}
                  placeholder="Select a reason"
                  options={RESCHEDULE_REASONS}
                />
                <Textarea
                  label="Notes"
                  error={err.rsNotes && 'Please add a note when the reason is "Other"'}
                  id="rsNotes"
                  rows={2}
                  maxLength={200}
                  placeholder="Optional remarks for the front desk..."
                  value={rsNotes}
                  onChange={(value) => {
                    setRsNotes(value)
                    clearErr('rsNotes')
                  }}
                />
              </div>
            </div>
          </section>

          {/* Cancel */}
          <section className="card" hidden={mode !== 'cancel'}>
            <div className="card-head">
              <div className="card-head-icon danger">
                <Icon name="x" />
              </div>
              <div>
                <h2 className="card-title">Cancel This Appointment</h2>
                <p className="card-sub">
                  The time slot is released for other patients. A cancelled appointment can&apos;t be reopened.
                </p>
              </div>
            </div>
            <div className="card-body cancel-body">
              <div className={err.cReason ? 'invalid' : ''}>
                <div className="pick-label">
                  Cancellation Reason <span className="req">*</span>
                </div>
                <div className="reason-grid">
                  {CANCEL_REASONS.map((r) => (
                    <label key={r} className={`reason-option ${cReason === r ? 'checked' : ''}`}>
                      <input
                        type="radio"
                        name="cReason"
                        value={r}
                        checked={cReason === r}
                        onChange={() => {
                          setCReason(r)
                          clearErr('cReason', ...(r !== 'Other' ? ['cNotes'] : []))
                        }}
                      />{' '}
                      {r}
                    </label>
                  ))}
                </div>
                {err.cReason && <p className="error-text">Please choose a reason</p>}
              </div>
              <div>
                <Textarea
                  label="Additional Notes"
                  id="cNotes"
                  rows={3}
                  maxLength={200}
                  showCount
                  placeholder="Optional remarks..."
                  error={err.cNotes && 'Please add a note when the reason is "Other"'}
                  value={cNotes}
                  onChange={(value) => {
                    setCNotes(value)
                    clearErr('cNotes')
                  }}
                />
              </div>
            </div>
          </section>
        </div>

        <aside className="rc-side">
          {/* Summary + confirm */}
          <section className="card">
            <div className="card-head">
              <div className="card-head-icon">
                <Icon name="fileText" />
              </div>
              <h2 className="card-title">{mode === 'reschedule' ? 'Reschedule Summary' : 'Cancellation Summary'}</h2>
            </div>
            <div className="card-body">
              {mode === 'reschedule' ? (
                <>
                  <div className="sum-block">
                    <div className="sum-label">Current</div>
                    <div className="sum-when">
                      {formatDate(appt.date)} · {formatTime(appt.time)}
                    </div>
                    <div className="sum-sub">{docName(curDoc)}</div>
                  </div>
                  <div className="sum-arrow">
                    <Icon name="arrowLeft" />
                  </div>
                  {pick.time ? (
                    <div className="sum-block new">
                      <div className="sum-label">New</div>
                      <div className="sum-when">
                        {formatDate(pick.date)} · {formatTime(pick.time)}
                      </div>
                      <div className="sum-sub">
                        {docName(chosen)}
                        {pick.doctorId !== appt.doctorId ? ' · new doctor' : ''}
                      </div>
                    </div>
                  ) : (
                    <div className="sum-block new empty">
                      <div className="sum-label">New</div>
                      <div className="sum-sub">Pick a date and a free time slot</div>
                    </div>
                  )}
                  {appt.status === 'Confirmed' && (
                    <p className="sum-note">
                      This appointment is Confirmed. After rescheduling it goes back to <strong>Scheduled</strong> until
                      the patient confirms the new time.
                    </p>
                  )}
                  {isLate && (
                    <p className="sum-note warn">
                      Less than 2 hours to the start time: this will be recorded as a late change.
                    </p>
                  )}
                  {notifyRow}
                  <div className="sum-actions">
                    <Button icon={<Icon name="calendarClock" />} onClick={confirmReschedule}>
                      Confirm Reschedule
                    </Button>
                    <LinkButton variant="secondary" to={detailsUrl}>
                      Discard Changes
                    </LinkButton>
                  </div>
                </>
              ) : (
                <>
                  <div className="sum-block cancel">
                    <div className="sum-label">To be cancelled</div>
                    <div className="sum-when">
                      {formatDate(appt.date)} · {formatTime(appt.time)}
                    </div>
                    <div className="sum-sub">
                      {appt.patientName} with {docName(curDoc)}
                    </div>
                  </div>
                  <p className={`sum-note${isLate ? ' warn' : ''}`}>
                    {isLate
                      ? 'Less than 2 hours to the start time: this will be recorded as a late cancellation.'
                      : 'The time slot will be released so it can be booked by another patient.'}
                  </p>
                  {notifyRow}
                  <div className="sum-actions">
                    <Button variant="danger" icon={<Icon name="x" />} onClick={confirmCancel}>
                      Confirm Cancellation
                    </Button>
                    <LinkButton variant="secondary" to={detailsUrl}>
                      Keep Appointment
                    </LinkButton>
                  </div>
                </>
              )}
            </div>
          </section>

          {/* Change history */}
          <section className="card">
            <div className="card-head">
              <div className="card-head-icon">
                <Icon name="clock" />
              </div>
              <h2 className="card-title">Change History</h2>
            </div>
            <div className="card-body">
              <ol className="history">
                {[...apptHistory(appt)].reverse().map((h) => (
                  <li key={h.status + h.at}>
                    <span
                      className="h-dot"
                      style={{
                        background: histColors[h.status] || (APPT_STATUS[h.status] || APPT_STATUS.Scheduled).color,
                      }}
                    />
                    <div>
                      <div className="h-name">{h.status}</div>
                      {h.note && <div className="h-note">{h.note}</div>}
                      <div className="h-time">{formatStamp(h.at)}</div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          {/* Rules */}
          <section className="card policy">
            <div className="card-head">
              <div className="card-head-icon">
                <Icon name="shield" />
              </div>
              <h2 className="card-title">Clinic Rules</h2>
            </div>
            <div className="card-body">
              <ul>
                <li>
                  Only <strong>Scheduled</strong> or <strong>Confirmed</strong> appointments can be changed.
                </li>
                <li>
                  Changes within <strong>2 hours</strong> of the start time are marked as late.
                </li>
                <li>
                  A rescheduled appointment goes back to <strong>Scheduled</strong> until the patient confirms the new
                  time.
                </li>
                <li>Cancelled appointments can&apos;t be reopened. Book a new appointment instead.</li>
              </ul>
            </div>
          </section>
        </aside>
      </div>
    </ClinicPage>
  )
}

function Slots({ doctor, info, date, picked, onPick }) {
  const empty = (title, text) => (
    <div className="slots-empty">
      <Icon name="calendarOff" size={22} />
      <div>
        <strong>{title}</strong>
        {text}
      </div>
    </div>
  )
  if (!doctor) return empty('No doctor selected', 'Choose a doctor to see free time slots.')
  if (info.state === 'leave')
    return empty(
      `${docName(doctor)} is on leave`,
      `${info.leave.reason || 'Leave'} until ${formatDate(info.leave.to)}. Pick another date.`,
    )
  if (info.state === 'off')
    return empty(`${docName(doctor)} doesn't work on ${DAY_NAMES[dayKey(date)]}s`, 'Pick a highlighted date above.')
  const groups = [
    ['Morning', (m) => m < 12 * 60],
    ['Afternoon', (m) => m >= 12 * 60 && m < 17 * 60],
    ['Evening', (m) => m >= 17 * 60],
  ]
  return groups.map(([name, test]) => {
    const list = info.slots.filter((s) => test(toMinutes(s.time)))
    if (!list.length) return null
    return (
      <div className="slot-group" key={name}>
        <div className="slot-group-label">
          {name}{' '}
          <em>
            {list.filter((s) => s.free).length} of {list.length} free
          </em>
        </div>
        <div className="slot-grid">
          {list.map((s) => {
            const cls = s.current
              ? 'current'
              : s.booked
                ? 'booked'
                : s.past
                  ? 'past'
                  : s.time === picked
                    ? 'selected'
                    : ''
            const title = s.current
              ? 'Current appointment time'
              : s.booked
                ? 'Already booked'
                : s.past
                  ? 'This time has passed'
                  : 'Available'
            return (
              <button
                type="button"
                key={s.time}
                className={`slot ${cls}`}
                title={title}
                disabled={!s.free}
                onClick={() => onPick(s.time)}
              >
                {formatTime(s.time)}
              </button>
            )
          })}
        </div>
      </div>
    )
  })
}
