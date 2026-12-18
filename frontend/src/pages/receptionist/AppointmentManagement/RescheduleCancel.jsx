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

const slotTone = {
  current: 'border-[#B45309] bg-[#FEF3C7] text-[#B45309] cursor-not-allowed enabled:hover:border-primary',
  booked: 'border-divider bg-table-header text-muted cursor-not-allowed line-through enabled:hover:border-primary',
  past: 'border-divider bg-table-header text-muted cursor-not-allowed enabled:hover:border-primary',
  selected: 'border-primary bg-primary text-white cursor-pointer',
  '': 'border-input-border bg-white text-body-text cursor-pointer enabled:hover:border-primary',
}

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
        className="flex flex-col gap-1.5 w-90 max-w-full"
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
      <section className="grid grid-cols-[1.3fr_1.2fr_1fr_auto] items-center border border-divider bg-white rounded-[10px] max-[1280px]:grid-cols-2 max-[640px]:grid-cols-1">
        <div className="flex items-center gap-3 px-[22px] py-[18px] min-w-0 not-first:border-l not-first:border-l-divider max-[1280px]:nth-[3]:border-l-0 max-[1280px]:nth-[n+3]:border-t max-[1280px]:nth-[n+3]:border-t-divider max-[640px]:not-first:border-t max-[640px]:not-first:border-l-0 max-[640px]:not-first:border-t-divider">
          <div className="grid place-items-center size-11 overflow-hidden rounded-full bg-[#EFF6FF] text-primary font-semibold text-[13px] shrink-0">
            {initials(appt.patientName)}
          </div>
          <div className="min-w-0">
            <div className="truncate font-semibold">{appt.patientName}</div>
            <div className="text-[12px] text-muted">
              {appt.patientId} · {formatPhone(appt.phone)}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3 px-[22px] py-[18px] min-w-0 not-first:border-l not-first:border-l-divider max-[1280px]:nth-[3]:border-l-0 max-[1280px]:nth-[n+3]:border-t max-[1280px]:nth-[n+3]:border-t-divider max-[640px]:not-first:border-t max-[640px]:not-first:border-l-0 max-[640px]:not-first:border-t-divider">
          <div className="grid place-items-center size-10 border border-divider rounded-[6px] bg-app-background text-muted shrink-0">
            <Icon name="stethoscope" />
          </div>
          <div className="min-w-0">
            <div className="text-[12px] text-muted">Doctor</div>
            <div className="mt-0.5 truncate font-semibold">{docName(curDoc)}</div>
            <div className="text-[12px] text-muted">
              {curDoc ? `${curDoc.specialization}${curDoc.room ? ` • ${curDoc.room}` : ''}` : '—'}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3 px-[22px] py-[18px] min-w-0 not-first:border-l not-first:border-l-divider max-[1280px]:nth-[3]:border-l-0 max-[1280px]:nth-[n+3]:border-t max-[1280px]:nth-[n+3]:border-t-divider max-[640px]:not-first:border-t max-[640px]:not-first:border-l-0 max-[640px]:not-first:border-t-divider">
          <div className="grid place-items-center size-10 border border-divider rounded-[6px] bg-app-background text-muted shrink-0">
            <Icon name="calendar" />
          </div>
          <div className="min-w-0">
            <div className="text-[12px] text-muted">Current Date &amp; Time</div>
            <div className="mt-0.5 truncate font-semibold">{formatDate(appt.date)}</div>
            <div className="text-[12px] text-muted">
              {formatTime(appt.time)} – {formatTime(apptEnd(appt))}
            </div>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1.5 px-[22px] py-[18px] min-w-0 not-first:border-l not-first:border-l-divider max-[1280px]:nth-[3]:border-l-0 max-[1280px]:nth-[n+3]:border-t max-[1280px]:nth-[n+3]:border-t-divider max-[640px]:not-first:border-t max-[640px]:not-first:border-l-0 max-[640px]:not-first:border-t-divider">
          <AppointmentStatusBadge status={appt.status} />
          <span className="text-[12px] text-muted">{appt.type}</span>
        </div>
      </section>
    </>
  )

  /* Locked: only Scheduled or Confirmed can be changed */
  if (!canChange) {
    return (
      <ClinicPage {...pageProps}>
        {currentCard}
        <div className="flex flex-col items-center gap-2.5 px-6 py-10 mt-4 border border-divider rounded-[6px] text-[14px] leading-[1.5] bg-white text-muted text-center">
          <h2 className="text-body-text text-[18px]">This appointment is {appt.status.toLowerCase()}</h2>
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
    <label className="flex items-start gap-2.5 p-3 mt-4 border border-divider rounded-[6px] cursor-pointer text-[13px]">
      <input
        type="checkbox"
        checked={notify}
        onChange={(e) => setNotify(e.target.checked)}
        className="size-4 mt-px accent-primary"
      />
      <span>
        <strong className="block font-semibold">Notify patient by SMS</strong>
        <span className="text-muted text-[12px]">{formatPhone(appt.phone)}</span>
      </span>
    </label>
  )

  return (
    <ClinicPage {...pageProps}>
      {currentCard}

      {/* Warning when the start time is close or has passed */}
      {isLate && (
        <div className="flex items-start gap-2.5 px-4 py-3 mt-4 border border-[#FDE68A] rounded-[6px] text-[13px] leading-[1.5] bg-[#FEF3C7] text-[#92400E]">
          <Icon name="alert" size={18} className="mt-px shrink-0" />
          <div>
            <strong>Starts in {minutesUntil} minutes.</strong> Changing or cancelling now is recorded as a late change.
          </div>
        </div>
      )}
      {!isLate && apptStarted(appt) && (
        <div className="flex items-start gap-2.5 px-4 py-3 mt-4 border border-[#BFDBFE] rounded-[6px] text-[13px] leading-[1.5] bg-[#EFF6FF] text-[#1E40AF]">
          <Icon name="clock" size={18} className="mt-px shrink-0" />
          <div>
            <strong>The appointment time has passed.</strong> Move it to a new time, cancel it, or mark it as No Show on
            the{' '}
            <Link to={detailsUrl} className="text-primary font-semibold hover:underline">
              details page
            </Link>
            .
          </div>
        </div>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)_360px] items-start gap-5 mt-5 max-[1280px]:grid-cols-1">
        <div className="flex flex-col gap-4 min-w-0">
          {/* Reschedule / Cancel switch */}
          <div
            className="inline-flex gap-1 p-1 border border-divider self-start bg-white rounded-[10px]"
            role="tablist"
          >
            <button
              type="button"
              className={`inline-flex items-center gap-2 px-4 h-9 rounded-[6px] font-semibold! cursor-pointer ${mode === 'reschedule' ? 'bg-primary text-white' : 'text-muted hover:bg-app-background hover:text-body-text'}`}
              role="tab"
              aria-selected={mode === 'reschedule'}
              onClick={() => setMode('reschedule')}
            >
              <Icon name="calendarClock" className="size-4" /> Reschedule
            </button>
            <button
              type="button"
              className={`inline-flex items-center gap-2 px-4 h-9 rounded-[6px] font-semibold! cursor-pointer ${mode === 'cancel' ? 'text-white bg-danger' : 'text-muted hover:bg-app-background hover:text-body-text'}`}
              role="tab"
              aria-selected={mode === 'cancel'}
              onClick={() => setMode('cancel')}
            >
              <Icon name="x" className="size-4" /> Cancel Appointment
            </button>
          </div>

          {/* Reschedule */}
          <section className="border border-divider bg-white rounded-[10px]" hidden={mode !== 'reschedule'}>
            <div className="flex items-center gap-3 px-5 py-4 border-b border-divider max-[640px]:flex-wrap">
              <div className="grid place-items-center size-9 rounded-[6px] bg-[#EFF6FF] text-primary shrink-0">
                <Icon name="calendarClock" />
              </div>
              <div>
                <h2 className="text-[16px] leading-6 font-medium">Choose a New Date &amp; Time</h2>
                <p className="text-[12px] text-muted">
                  Only free slots inside the doctor&apos;s working hours can be picked
                </p>
              </div>
            </div>
            <div className="p-5 max-[640px]:p-3.5">
              <Select
                id="doctorSel"
                label="Doctor"
                required
                className="max-w-130"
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
              <p className={`mt-1.5 text-[13px] ${hint.warn ? 'text-[#B45309]' : 'text-muted'}`}>{hint.text}</p>

              <div className="flex flex-wrap items-center justify-between gap-3 mt-6 mb-3">
                <h3 className="text-[14px] font-semibold">Select Date</h3>
                <div className="flex items-center gap-1.5 text-[13px] text-muted">
                  <span className="mr-1.5 font-medium">
                    {fmt(days[0], { day: 'numeric', month: 'short' })} –{' '}
                    {fmt(days[6], { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                  <Button
                    variant="secondary"
                    className="size-9! p-0!"
                    icon={<Icon name="chevronLeft" />}
                    aria-label="Previous week"
                    title="Previous week"
                    disabled={pick.windowStart <= today}
                    onClick={() => setPick((p) => ({ ...p, windowStart: addDays(p.windowStart, -7) }))}
                  />
                  <Button
                    variant="secondary"
                    className="size-9! p-0!"
                    icon={<Icon name="chevronRight" />}
                    aria-label="Next week"
                    title="Next week"
                    disabled={addDays(pick.windowStart, 7) > lastDate}
                    onClick={() => setPick((p) => ({ ...p, windowStart: addDays(p.windowStart, 7) }))}
                  />
                </div>
              </div>
              <div className="grid grid-cols-7 gap-2.5 max-[640px]:grid-cols-4">
                {days.map((d) => {
                  const info = pick.doctorId && d <= lastDate ? dayInfo(pick.doctorId, d) : { state: 'off', free: 0 }
                  let tag = (
                    <span className="px-2 py-0.5 mt-1.5 text-[11px] font-semibold rounded-full bg-[#DCFCE7] text-success-strong whitespace-nowrap">
                      {info.free} free
                    </span>
                  )
                  if (d > lastDate)
                    tag = (
                      <span className="px-2 py-0.5 mt-1.5 text-[11px] font-semibold rounded-full bg-table-header text-muted whitespace-nowrap">
                        Too far
                      </span>
                    )
                  else if (info.state === 'leave')
                    tag = (
                      <span className="px-2 py-0.5 mt-1.5 text-[11px] font-semibold rounded-full bg-[#FEF3C7] text-[#B45309] whitespace-nowrap">
                        On leave
                      </span>
                    )
                  else if (info.state === 'off')
                    tag = (
                      <span className="px-2 py-0.5 mt-1.5 text-[11px] font-semibold rounded-full bg-table-header text-muted whitespace-nowrap">
                        Not working
                      </span>
                    )
                  else if (!info.free)
                    tag = (
                      <span className="px-2 py-0.5 mt-1.5 text-[11px] font-semibold rounded-full bg-table-header text-muted whitespace-nowrap">
                        Full
                      </span>
                    )
                  return (
                    <button
                      type="button"
                      key={d}
                      className={`group relative flex flex-col items-center gap-0.5 px-1.5 py-2.5 border rounded-[10px] cursor-pointer transition-[border-color,box-shadow] duration-150 disabled:cursor-not-allowed ${d === pick.date ? 'border-primary bg-[#EFF6FF] shadow-[0_0_0_3px_rgba(37,99,235,0.12)]' : 'border-divider bg-white enabled:hover:border-primary disabled:bg-app-background'} ${d === today ? "after:absolute after:px-1.5 after:py-0 after:content-['Today'] after:-top-2 after:left-1/2 after:-translate-x-1/2 after:rounded-full after:bg-body-text after:text-white after:text-[10px]! after:font-semibold! after:leading-4!" : ''}`}
                      disabled={!info.free}
                      onClick={() => setPick((p) => ({ ...p, date: d, time: null }))}
                    >
                      <span className="text-[12px] text-muted font-medium uppercase tracking-[0.03em]">
                        {fmt(d, { weekday: 'short' })}
                      </span>
                      <span
                        className={`text-[20px] font-bold leading-[1.2] ${d === pick.date ? 'text-primary' : 'group-disabled:text-muted'}`}
                      >
                        {fmt(d, { day: 'numeric' })}
                      </span>
                      <span className="text-[12px] text-muted">{fmt(d, { month: 'short' })}</span>
                      {tag}
                    </button>
                  )
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 mt-6 mb-3">
                <h3 className="text-[14px] font-semibold">
                  Available Time Slots · {fmt(pick.date, { weekday: 'long', day: 'numeric', month: 'long' })}
                </h3>
                <div className="flex flex-wrap gap-3.5 text-[12px] text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <i className="free size-3 border border-input-border rounded-[3px] bg-white" /> Available
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <i className="size-3 border border-primary rounded-[3px] bg-primary" /> Selected
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <i className="size-3 border border-[#B45309] rounded-[3px] bg-[#FEF3C7]" /> Current time
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <i className="size-3 border border-divider rounded-[3px] bg-table-header" /> Booked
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
              {err.slot && <p className="mt-2 text-[13px] text-danger">Please pick a new time slot</p>}

              <div className="grid grid-cols-2 gap-4 pt-[22px] mt-6 border-t border-divider max-[640px]:grid-cols-1">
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
          <section className="border border-divider bg-white rounded-[10px]" hidden={mode !== 'cancel'}>
            <div className="flex items-center gap-3 px-5 py-4 border-b border-divider max-[640px]:flex-wrap">
              <div className="grid place-items-center size-9 text-danger rounded-[6px] bg-danger-light shrink-0">
                <Icon name="x" />
              </div>
              <div>
                <h2 className="text-[16px] leading-6 font-medium">Cancel This Appointment</h2>
                <p className="text-[12px] text-muted">
                  The time slot is released for other patients. A cancelled appointment can&apos;t be reopened.
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-5 p-5 max-[640px]:p-3.5">
              <div>
                <div className="mb-2 text-[13px] font-medium">
                  Cancellation Reason <span className="text-danger">*</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 max-[640px]:grid-cols-1">
                  {CANCEL_REASONS.map((r) => (
                    <label
                      key={r}
                      className={`flex items-center gap-2.5 px-3.5 py-3 border rounded-[6px] cursor-pointer font-medium ${cReason === r ? (err.cReason ? 'border-[#FCA5A5]' : 'border-danger') : err.cReason ? 'border-[#FCA5A5]' : 'border-input-border hover:border-danger'} ${cReason === r ? 'bg-[#FEF2F2]' : ''}`}
                    >
                      <input
                        type="radio"
                        name="cReason"
                        value={r}
                        checked={cReason === r}
                        onChange={() => {
                          setCReason(r)
                          clearErr('cReason', ...(r !== 'Other' ? ['cNotes'] : []))
                        }}
                        className="size-4 accent-danger"
                      />{' '}
                      {r}
                    </label>
                  ))}
                </div>
                {err.cReason && <p className="mt-2 text-[13px] text-danger">Please choose a reason</p>}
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

        <aside className="flex flex-col gap-4 min-w-0">
          {/* Summary + confirm */}
          <section className="border border-divider bg-white rounded-[10px]">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-divider max-[640px]:flex-wrap">
              <div className="grid place-items-center size-9 rounded-[6px] bg-[#EFF6FF] text-primary shrink-0">
                <Icon name="fileText" />
              </div>
              <h2 className="text-[16px] leading-6 font-medium">
                {mode === 'reschedule' ? 'Reschedule Summary' : 'Cancellation Summary'}
              </h2>
            </div>
            <div className="p-5 max-[640px]:p-3.5">
              {mode === 'reschedule' ? (
                <>
                  <div className="p-3.5 border border-divider rounded-[6px] bg-app-background">
                    <div className="text-[11px] font-bold tracking-[0.05em] uppercase text-muted">Current</div>
                    <div className="mt-1.5 font-semibold text-[15px]">
                      {formatDate(appt.date)} · {formatTime(appt.time)}
                    </div>
                    <div className="mt-0.5 text-[13px] text-muted">{docName(curDoc)}</div>
                  </div>
                  <div className="grid place-items-center h-[30px] text-muted">
                    <Icon name="arrowLeft" className="size-[18px] -rotate-90" />
                  </div>
                  {pick.time ? (
                    <div className="p-3.5 border border-[#BFDBFE] rounded-[6px] bg-[#EFF6FF]">
                      <div className="text-[11px] font-bold tracking-[0.05em] uppercase text-primary">New</div>
                      <div className="mt-1.5 font-semibold text-[15px]">
                        {formatDate(pick.date)} · {formatTime(pick.time)}
                      </div>
                      <div className="mt-0.5 text-[13px] text-muted">
                        {docName(chosen)}
                        {pick.doctorId !== appt.doctorId ? ' · new doctor' : ''}
                      </div>
                    </div>
                  ) : (
                    <div className="p-3.5 border border-dashed border-[#BFDBFE] rounded-[6px] bg-white">
                      <div className="text-[11px] font-bold tracking-[0.05em] uppercase text-primary">New</div>
                      <div className="mt-0.5 text-[13px] text-muted">Pick a date and a free time slot</div>
                    </div>
                  )}
                  {appt.status === 'Confirmed' && (
                    <p className="mt-3.5 text-[12px] text-muted leading-[1.5]">
                      This appointment is Confirmed. After rescheduling it goes back to <strong>Scheduled</strong> until
                      the patient confirms the new time.
                    </p>
                  )}
                  {isLate && (
                    <p className="mt-3.5 text-[12px] text-[#B45309] leading-[1.5]">
                      Less than 2 hours to the start time: this will be recorded as a late change.
                    </p>
                  )}
                  {notifyRow}
                  <div className="flex flex-col gap-2 mt-4">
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
                  <div className="p-3.5 border border-danger-hover-light rounded-[6px] bg-[#FEF2F2]">
                    <div className="text-[11px] font-bold tracking-[0.05em] uppercase text-danger">To be cancelled</div>
                    <div className="mt-1.5 font-semibold text-[15px]">
                      {formatDate(appt.date)} · {formatTime(appt.time)}
                    </div>
                    <div className="mt-0.5 text-[13px] text-muted">
                      {appt.patientName} with {docName(curDoc)}
                    </div>
                  </div>
                  <p className={`mt-3.5 text-[12px] leading-[1.5] ${isLate ? 'text-[#B45309]' : 'text-muted'}`}>
                    {isLate
                      ? 'Less than 2 hours to the start time: this will be recorded as a late cancellation.'
                      : 'The time slot will be released so it can be booked by another patient.'}
                  </p>
                  {notifyRow}
                  <div className="flex flex-col gap-2 mt-4">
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
          <section className="border border-divider bg-white rounded-[10px]">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-divider max-[640px]:flex-wrap">
              <div className="grid place-items-center size-9 rounded-[6px] bg-[#EFF6FF] text-primary shrink-0">
                <Icon name="clock" />
              </div>
              <h2 className="text-[16px] leading-6 font-medium">Change History</h2>
            </div>
            <div className="p-5 max-[640px]:p-3.5">
              <ol className="flex flex-col">
                {[...apptHistory(appt)].reverse().map((h) => (
                  <li
                    key={h.status + h.at}
                    className="relative flex gap-3 pb-4 last:pb-0 before:absolute before:left-[5px] before:top-3.5 before:bottom-0 before:w-0.5 before:bg-divider last:before:hidden"
                  >
                    <span
                      className="relative size-3 mt-[3px] rounded-full shrink-0 z-1 shadow-[0_0_0_3px_#fff]"
                      style={{
                        background: histColors[h.status] || (APPT_STATUS[h.status] || APPT_STATUS.Scheduled).color,
                      }}
                    />
                    <div>
                      <div className="font-semibold text-[13px]">{h.status}</div>
                      {h.note && <div className="mt-0.5 text-[12px] text-muted">{h.note}</div>}
                      <div className="mt-0.5 text-[12px] text-muted">{formatStamp(h.at)}</div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          {/* Rules */}
          <section className="border border-divider bg-white rounded-[10px]">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-divider max-[640px]:flex-wrap">
              <div className="grid place-items-center size-9 rounded-[6px] bg-[#EFF6FF] text-primary shrink-0">
                <Icon name="shield" />
              </div>
              <h2 className="text-[16px] leading-6 font-medium">Clinic Rules</h2>
            </div>
            <div className="p-5 max-[640px]:p-3.5">
              <ul className="flex flex-col gap-2 pl-[18px] text-[13px] text-muted leading-[1.5]">
                <li>
                  Only <strong className="text-body-text font-semibold">Scheduled</strong> or{' '}
                  <strong className="text-body-text font-semibold">Confirmed</strong> appointments can be changed.
                </li>
                <li>
                  Changes within <strong className="text-body-text font-semibold">2 hours</strong> of the start time are
                  marked as late.
                </li>
                <li>
                  A rescheduled appointment goes back to{' '}
                  <strong className="text-body-text font-semibold">Scheduled</strong> until the patient confirms the new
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
    <div className="flex items-center gap-3 p-[22px] border border-dashed border-input-border rounded-[10px] text-muted">
      <Icon name="calendarOff" size={22} className="text-muted shrink-0" />
      <div>
        <strong className="block mb-0.5 text-body-text">{title}</strong>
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
      <div className="not-first:mt-3.5" key={name}>
        <div className="flex items-center gap-2 mb-2 text-[12px] font-semibold text-muted">
          {name}{' '}
          <em className="not-italic font-medium text-muted">
            {list.filter((s) => s.free).length} of {list.length} free
          </em>
        </div>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2">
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
                className={`border h-[38px] rounded-[6px] font-semibold! text-[13px]! enabled:hover:text-primary ${slotTone[cls]}`}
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
