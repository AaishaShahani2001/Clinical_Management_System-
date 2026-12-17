/* Doctor Availability & Schedule Management — Oshani
   Open a doctor directly with: /admin/staff/availability?doctor=DOC-0001 */

import { Fragment, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import ActionButton from '../../../components/common/ActionButton.jsx'
import Button from '../../../components/common/Button.jsx'
import DatePicker from '../../../components/common/DatePicker.jsx'
import EmptyState from '../../../components/common/EmptyState.jsx'
import Feedback from '../../../components/common/Feedback.jsx'
import InputField from '../../../components/common/InputField.jsx'
import { Modal } from '../../../components/common/Overlays.jsx'
import SearchBar from '../../../components/common/SearchBar.jsx'
import Select from '../../../components/common/Select.jsx'
import StatusBadge from '../../../components/common/StatusBadge.jsx'
import TimePicker from '../../../components/common/TimePicker.jsx'
import Toggle from '../../../components/common/Toggle.jsx'
import ClinicPage from '../../../components/project-specific/ClinicPage.jsx'
import DoctorModuleTabs from '../../../components/project-specific/DoctorModuleTabs.jsx'
import Icon from '../../../components/project-specific/Icon.jsx'
import LinkButton from '../../../components/project-specific/LinkButton.jsx'
import { DOCTOR_BADGE, defaultSchedule, loadData, saveData } from '../../../features/other-modules/clinicData.js'
import useEscapeKey from '../../../hooks/useEscapeKey.js'
import useUnsavedChanges from '../../../hooks/useUnsavedChanges.js'
import {
  DAYS,
  DAY_NAMES,
  dayKey,
  formatDate,
  formatTime,
  fromMinutes,
  initials,
  nowMin,
  plural,
  todayISO,
  toMinutes,
} from '../../../utils/format.js'
import { showToast } from '../../../utils/showToast.jsx'
import './Availability.css'

const SLOT_OPTIONS = [10, 15, 20, 30, 45, 60]
const TIME_FIELDS = ['start', 'end', 'breakStart', 'breakEnd']
const FRAME = {
  scope: 'page-availability',
  crumbs: [{ label: 'Doctor Management', to: '/admin/staff' }, { label: 'Availability' }],
  title: 'Doctor Availability & Schedule Management',
  subtitle: "Set each doctor's weekly working hours, breaks, slot length and leave days.",
}
const clone = (o) => JSON.parse(JSON.stringify(o))

/* ---------- Schedule maths ---------- */
function validateDay(d, slotMinutes) {
  if (!d.on) return null
  if (!d.start || !d.end) return { msg: 'Enter a start and end time', bad: [!d.start && 'start', !d.end && 'end'] }
  const s = toMinutes(d.start)
  const e = toMinutes(d.end)
  if (e <= s) return { msg: 'End time must be after start time', bad: ['end'] }
  if (e - s < slotMinutes) return { msg: `Working hours must be at least one ${slotMinutes}-minute slot`, bad: ['end'] }
  if (d.breakStart || d.breakEnd) {
    if (!d.breakStart || !d.breakEnd)
      return {
        msg: 'Enter both break times, or clear both',
        bad: [!d.breakStart && 'breakStart', !d.breakEnd && 'breakEnd'],
      }
    const bs = toMinutes(d.breakStart)
    const be = toMinutes(d.breakEnd)
    if (be <= bs) return { msg: 'Break end must be after break start', bad: ['breakEnd'] }
    if (bs < s || be > e) return { msg: 'The break must be inside working hours', bad: ['breakStart', 'breakEnd'] }
  }
  return null
}

function daySlots(d, slotMinutes) {
  if (!d.on || validateDay(d, slotMinutes)) return []
  const s = toMinutes(d.start)
  const e = toMinutes(d.end)
  const bs = d.breakStart ? toMinutes(d.breakStart) : null
  const be = d.breakEnd ? toMinutes(d.breakEnd) : null
  const out = []
  for (let t = s; t + slotMinutes <= e; t += slotMinutes) {
    if (bs !== null && t < be && t + slotMinutes > bs) continue // overlaps the break
    out.push(t)
  }
  return out
}

function dayMinutes(d, slotMinutes) {
  if (!d.on || validateDay(d, slotMinutes)) return 0
  const brk = d.breakStart ? toMinutes(d.breakEnd) - toMinutes(d.breakStart) : 0
  return toMinutes(d.end) - toMinutes(d.start) - brk
}

const workingDays = (sch) => DAYS.filter((k) => sch.week[k].on).length
const leaveOn = (sch, iso) => sch.leaves.find((l) => iso >= l.from && iso <= l.to)

function Avatar({ doctor, className = 'avatar' }) {
  return <div className={className}>{doctor.photo ? <img src={doctor.photo} alt="" /> : initials(doctor.fullName)}</div>
}

export default function Availability() {
  const [params, setParams] = useSearchParams()
  const [doctors] = useState(() => loadData('doctors'))
  const [schedules, setSchedules] = useState(() => loadData('schedules'))
  const [appointments, setAppointments] = useState(() => loadData('appointments'))
  const scheduleOf = (id) => schedules[id] || defaultSchedule()

  const [selectedId, setSelectedId] = useState(() => {
    const wanted = params.get('doctor')
    if (doctors.some((d) => d.id === wanted)) return wanted
    return doctors.length ? doctors[0].id : null
  })
  const [draft, setDraft] = useState(() => (selectedId ? clone(scheduleOf(selectedId)) : null))
  const [dirty, setDirty] = useState(false)
  const [searchText, setSearchText] = useState('')
  const [previewDate, setPreviewDate] = useState(todayISO())
  const [leaveFrom, setLeaveFrom] = useState('')
  const [leaveTo, setLeaveTo] = useState('')
  const [leaveReason, setLeaveReason] = useState('')
  const [leaveError, setLeaveError] = useState('')
  const [pendingLeave, setPendingLeave] = useState(null)
  const [pendingDayOff, setPendingDayOff] = useState(null)

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'cc_appointments') setAppointments(loadData('appointments'))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // Keep ?doctor= in the address bar in step with the selected doctor
  useEffect(() => {
    if (selectedId && params.get('doctor') !== selectedId) setParams({ doctor: selectedId }, { replace: true })
  }, [selectedId, params, setParams])

  useUnsavedChanges(dirty)
  useEscapeKey(Boolean(pendingLeave || pendingDayOff), () => {
    setPendingLeave(null)
    setPendingDayOff(null)
  })

  /* Change the draft through a copy, and mark it unsaved. */
  const change = (fn) => {
    setDraft((d) => {
      const next = clone(d)
      fn(next)
      return next
    })
    setDirty(true)
  }

  const selectDoctor = (id) => {
    if (id === selectedId) return
    if (dirty && !window.confirm('You have unsaved changes for this doctor. Discard them?')) return
    setSelectedId(id)
    setDraft(clone(scheduleOf(id)))
    setDirty(false)
    setLeaveError('')
  }

  if (!doctors.length) {
    return (
      <ClinicPage {...FRAME}>
        <DoctorModuleTabs />
        <EmptyState title="No doctors yet" description="Add a doctor first." />
      </ClinicPage>
    )
  }

  const today = todayISO()
  const todayKey = dayKey(today)
  const doctor = doctors.find((x) => x.id === selectedId)
  const slotMinutes = draft.slotMinutes

  /* ---------- Doctor list ---------- */
  const q = searchText.trim().toLowerCase()
  const shownDoctors = doctors.filter(
    (d) => !q || d.fullName.toLowerCase().includes(q) || d.specialization.toLowerCase().includes(q),
  )

  /* ---------- Summary ---------- */
  const totalMin = DAYS.reduce((sum, k) => sum + dayMinutes(draft.week[k], slotMinutes), 0)
  const totalSlots = DAYS.reduce((sum, k) => sum + daySlots(draft.week[k], slotMinutes).length, 0)
  const hours = Math.round((totalMin / 60) * 10) / 10

  /* ---------- Actions ---------- */
  const copyMonday = () => {
    const mon = draft.week.mon
    if (!mon.on) return showToast('Turn Monday on first', 'error')
    if (validateDay(mon, slotMinutes)) return showToast("Fix Monday's times first", 'error')
    change((d) => {
      ;['tue', 'wed', 'thu', 'fri'].forEach((k) => {
        d.week[k] = clone(mon)
      })
    })
    return showToast("Monday's hours were copied to Tuesday – Friday")
  }

  const changeLeaveFrom = (value) => {
    setLeaveFrom(value)
    setLeaveError('')
    if (!leaveTo || leaveTo < value) setLeaveTo(value)
  }

  const conflictsFor = (docId, from, to) =>
    appointments
      .filter(
        (a) =>
          a.doctorId === docId &&
          a.date >= from &&
          a.date <= to &&
          ['Scheduled', 'Confirmed', 'Checked In'].includes(a.status),
      )
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))

  const dayConflictsFor = (docId, weekday) =>
    appointments
      .filter(
        (a) =>
          a.doctorId === docId &&
          a.date >= today &&
          dayKey(a.date) === weekday &&
          ['Scheduled', 'Confirmed', 'Checked In'].includes(a.status),
      )
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))

  const toggleDay = (weekday, checked) => {
    if (!checked) {
      const conflicts = dayConflictsFor(selectedId, weekday)
      if (conflicts.length > 0) {
        setPendingDayOff({ weekday, conflicts })
        return
      }
    }
    change((n) => {
      n.week[weekday].on = checked
    })
  }

  const confirmDayOff = () => {
    if (!pendingDayOff) return
    const { weekday, conflicts } = pendingDayOff
    change((n) => {
      n.week[weekday].on = false
    })
    setPendingDayOff(null)
    showToast(
      `${DAY_NAMES[weekday]} turned off (${conflicts.length} upcoming appointment${conflicts.length === 1 ? '' : 's'} still booked) — click Save Schedule`,
      'warning',
    )
  }

  const commitLeave = (from, to, reason, hadConflicts) => {
    change((d) => {
      d.leaves.push({ id: `LV-${Date.now()}`, from, to, reason })
    })
    setLeaveFrom('')
    setLeaveTo('')
    setLeaveReason('')
    setPendingLeave(null)
    showToast(
      hadConflicts
        ? 'Leave added with existing bookings — remember to reschedule/cancel them and Save Schedule'
        : 'Leave added — click Save Schedule to keep your changes',
      hadConflicts ? 'warning' : 'info',
    )
  }

  const addLeave = (e) => {
    e.preventDefault()
    const from = leaveFrom
    const to = leaveTo || from
    const reason = leaveReason.trim()
    let msg = ''
    if (!from) msg = 'Choose a start date'
    else if (from < today) msg = "Leave can't start in the past"
    else if (to < from) msg = 'The end date must be on or after the start date'
    else if (reason.length < 3) msg = 'Enter a reason (at least 3 characters)'
    else if (draft.leaves.some((l) => from <= l.to && to >= l.from))
      msg = 'These dates overlap leave that is already added'
    setLeaveError(msg)
    if (msg) return

    const conflicts = conflictsFor(selectedId, from, to)
    if (conflicts.length > 0) {
      setPendingLeave({ from, to, reason, conflicts })
      return
    }
    commitLeave(from, to, reason, false)
  }

  const removeLeave = (id) =>
    change((d) => {
      d.leaves = d.leaves.filter((l) => l.id !== id)
    })

  const save = () => {
    const bad = DAYS.filter((k) => validateDay(draft.week[k], slotMinutes))
    if (bad.length) {
      showToast(`Fix the times for ${bad.map((k) => DAY_NAMES[k]).join(', ')}`, 'error')
      document.querySelector(`[data-row="${bad[0]}"] input[aria-invalid="true"]`)?.focus()
      return
    }
    const next = { ...schedules, [selectedId]: clone(draft) }
    saveData('schedules', next)
    setSchedules(next)
    setDirty(false)
    const affected = new Set()
    DAYS.filter((k) => !draft.week[k].on).forEach((k) =>
      dayConflictsFor(selectedId, k).forEach((a) => affected.add(a.id)),
    )
    draft.leaves
      .filter((l) => l.to >= today)
      .forEach((l) => conflictsFor(selectedId, l.from, l.to).forEach((a) => affected.add(a.id)))
    if (affected.size > 0) {
      showToast(
        `Schedule saved — ${affected.size} upcoming appointment${affected.size === 1 ? '' : 's'} fall on off/leave days and need rescheduling`,
        'warning',
      )
    } else {
      showToast(`Schedule saved for ${doctor.title} ${doctor.fullName}`)
    }
  }

  const discard = () => {
    if (!window.confirm('Discard your unsaved changes?')) return
    setDraft(clone(scheduleOf(selectedId)))
    setDirty(false)
  }

  return (
    <ClinicPage {...FRAME}>
      <DoctorModuleTabs />

      <div className="avail-layout">
        {/* Left: doctor list */}
        <aside className="card doctor-panel">
          <div className="card-head">
            <div>
              <h2 className="card-title">Doctors</h2>
              <p className="card-sub">
                {doctors.length} doctor{doctors.length === 1 ? '' : 's'}
              </p>
            </div>
          </div>
          <div className="doctor-search">
            <SearchBar
              label="Search doctors"
              placeholder="Search doctors..."
              value={searchText}
              onChange={setSearchText}
            />
          </div>
          <div className="doctor-list">
            {shownDoctors.length ? (
              shownDoctors.map((d) => {
                const sch = scheduleOf(d.id) // saved schedule, not the unsaved draft
                const onLeaveToday = leaveOn(sch, today)
                return (
                  <button
                    type="button"
                    key={d.id}
                    className={`doc-item ${d.id === selectedId ? 'active' : ''}`}
                    onClick={() => selectDoctor(d.id)}
                  >
                    <Avatar doctor={d} />
                    <div className="min-w-0">
                      <div className="person-name">
                        {d.title} {d.fullName}
                      </div>
                      <div className="person-sub">{d.specialization}</div>
                    </div>
                    <div className="doc-item-meta">
                      <StatusBadge status={onLeaveToday ? 'on-leave' : DOCTOR_BADGE[d.status]} />
                      <div className="doc-days">{workingDays(sch)} days/week</div>
                    </div>
                  </button>
                )
              })
            ) : (
              <div className="list-empty">No doctors match your search.</div>
            )}
          </div>
        </aside>

        {/* Right: selected doctor's schedule */}
        <div className="schedule-area">
          {/* Doctor summary */}
          <section className="card summary-card">
            <div className="summary-person">
              <Avatar doctor={doctor} className="avatar avatar-xl" />
              <div className="min-w-0">
                <div className="summary-name">
                  {doctor.title} {doctor.fullName}
                </div>
                <div className="person-sub">
                  {doctor.specialization} · {doctor.id}
                  {doctor.room ? ` · ${doctor.room}` : ''}
                </div>
              </div>
            </div>
            <div className="summary-stats">
              <div className="stat">
                <div className="stat-label">Working days</div>
                <div className="stat-value">{workingDays(draft)}</div>
              </div>
              <div className="stat">
                <div className="stat-label">Weekly hours</div>
                <div className="stat-value">{hours}</div>
              </div>
              <div className="stat">
                <div className="stat-label">Slots / week</div>
                <div className="stat-value">{totalSlots}</div>
              </div>
            </div>
            <Select
              id="slotMinutes"
              className="slot-select"
              label="Slot duration"
              value={String(slotMinutes)}
              onChange={(value) =>
                change((d) => {
                  d.slotMinutes = Number(value)
                })
              }
              options={SLOT_OPTIONS.map((m) => ({ value: String(m), label: `${m} minutes` }))}
            />
            {doctor.status !== 'Active' && (
              <Feedback
                className="w-full"
                type="warning"
                message={`This doctor is marked as ${doctor.status} on their profile, so patients can't book them right now.`}
              />
            )}
          </section>

          {/* Weekly schedule */}
          <section className="card">
            <div className="card-head">
              <div className="card-head-icon">
                <Icon name="calendar" />
              </div>
              <div className="flex-1">
                <h2 className="card-title">Weekly Schedule</h2>
                <p className="card-sub">Turn a day on, then set working hours and an optional break</p>
              </div>
              <Button variant="secondary" icon={<Icon name="copy" />} onClick={copyMonday}>
                Copy Monday to weekdays
              </Button>
            </div>
            <div className="table-wrap">
              <table className="table week-table">
                <thead>
                  <tr>
                    <th>Day</th>
                    <th>Start</th>
                    <th>End</th>
                    <th>Break start</th>
                    <th>Break end</th>
                    <th className="text-right">Slots</th>
                  </tr>
                </thead>
                <tbody>
                  {DAYS.map((k) => {
                    const d = draft.week[k]
                    const err = validateDay(d, slotMinutes)
                    const mins = dayMinutes(d, slotMinutes)
                    const offConflicts = !d.on ? dayConflictsFor(selectedId, k).length : 0
                    let slotsCell
                    if (!d.on) {
                      slotsCell =
                        offConflicts > 0 ? (
                          <>
                            <span className="muted">Day off</span>
                            <small className="danger">
                              {offConflicts} appt{offConflicts === 1 ? '' : 's'}
                            </small>
                          </>
                        ) : (
                          <span className="muted">Day off</span>
                        )
                    } else if (err) slotsCell = '—'
                    else
                      slotsCell = (
                        <>
                          {daySlots(d, slotMinutes).length} slots
                          <small>
                            {Math.floor(mins / 60)}h {mins % 60 ? `${mins % 60}m` : ''}
                          </small>
                        </>
                      )

                    return (
                      <Fragment key={k}>
                        <tr
                          data-row={k}
                          className={`${d.on ? '' : 'off'} ${k === todayKey ? 'today' : ''} ${err ? 'has-error' : ''}`}
                        >
                          <td>
                            <Toggle
                              className="day-cell"
                              checked={d.on}
                              label={DAY_NAMES[k]}
                              onChange={(on) => toggleDay(k, on)}
                            />
                            {k === todayKey && <span className="today-pill">Today</span>}
                          </td>
                          {TIME_FIELDS.map((field) => (
                            <td key={field}>
                              <TimePicker
                                step="300"
                                aria-label={`${DAY_NAMES[k]} ${field}`}
                                value={d[field] || ''}
                                disabled={!d.on}
                                error={Boolean(err && err.bad.includes(field))}
                                onChange={(value) =>
                                  change((n) => {
                                    n.week[k][field] = value
                                  })
                                }
                              />
                            </td>
                          ))}
                          <td className="slots-cell">{slotsCell}</td>
                        </tr>
                        <tr className="day-error" hidden={!err}>
                          <td colSpan={6}>{err ? err.msg : ''}</td>
                        </tr>
                      </Fragment>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <div className="two-col">
            {/* Leave dates */}
            <section className="card">
              <div className="card-head">
                <div className="card-head-icon amber">
                  <Icon name="calendarOff" />
                </div>
                <div>
                  <h2 className="card-title">Leave &amp; Unavailable Dates</h2>
                  <p className="card-sub">No appointments can be booked on these dates</p>
                </div>
              </div>
              <div className="card-body">
                <form className="leave-form" noValidate onSubmit={addLeave}>
                  <DatePicker
                    id="leaveFrom"
                    label="From"
                    required
                    min={today}
                    value={leaveFrom}
                    onChange={changeLeaveFrom}
                  />
                  <DatePicker
                    id="leaveTo"
                    label="To"
                    required
                    min={leaveFrom || today}
                    value={leaveTo}
                    onChange={(value) => {
                      setLeaveTo(value)
                      setLeaveError('')
                    }}
                  />
                  <div className="leave-reason-row span-2">
                    <InputField
                      id="leaveReason"
                      className="flex-1"
                      label="Reason"
                      required
                      maxLength={60}
                      placeholder="e.g. Annual leave, Conference"
                      value={leaveReason}
                      onChange={(value) => {
                        setLeaveReason(value)
                        setLeaveError('')
                      }}
                    />
                    <Button type="submit" variant="secondary" icon={<Icon name="plus" />}>
                      Add
                    </Button>
                  </div>
                  {leaveError && (
                    <p className="error-text span-2" role="alert">
                      {leaveError}
                    </p>
                  )}
                </form>
                <LeaveList
                  leaves={draft.leaves}
                  today={today}
                  conflictsFor={(from, to) => conflictsFor(selectedId, from, to).length}
                  onRemove={removeLeave}
                />
              </div>
            </section>

            {/* Slot preview */}
            <section className="card">
              <div className="card-head">
                <div className="card-head-icon">
                  <Icon name="clock" />
                </div>
                <div className="flex-1">
                  <h2 className="card-title">Time Slot Preview</h2>
                  <p className="card-sub">Slots patients will see</p>
                </div>
                <DatePicker
                  className="preview-date"
                  aria-label="Preview date"
                  value={previewDate}
                  onChange={setPreviewDate}
                />
              </div>
              <div className="card-body">
                <SlotPreview draft={draft} iso={previewDate || today} today={today} />
              </div>
            </section>
          </div>

          {/* Save bar */}
          <div className="card save-bar">
            <span className={`save-status ${dirty ? 'dirty' : ''}`}>
              {dirty ? (
                <>
                  <span className="dot" />
                  You have unsaved changes
                </>
              ) : (
                <>
                  <Icon name="checkCircle" size={16} /> All changes saved
                </>
              )}
            </span>
            <div className="header-actions">
              <Button variant="secondary" icon={<Icon name="rotate" />} disabled={!dirty} onClick={discard}>
                Discard changes
              </Button>
              <Button icon={<Icon name="save" />} disabled={!dirty} onClick={save}>
                Save Schedule
              </Button>
            </div>
          </div>
        </div>
      </div>
      {pendingLeave && (
        <ConflictModal
          title="Appointments booked on these dates"
          conflicts={pendingLeave.conflicts}
          note="Adding leave blocks new bookings on these dates, but existing appointments will not be cancelled automatically. Please reschedule or cancel them."
          cancelText="Cancel"
          confirmText="Add Leave Anyway"
          onClose={() => setPendingLeave(null)}
          onConfirm={() => commitLeave(pendingLeave.from, pendingLeave.to, pendingLeave.reason, true)}
        >
          {doctor.title} {doctor.fullName} has{' '}
          <strong>{plural(pendingLeave.conflicts.length, 'active appointment')}</strong>{' '}
          {pendingLeave.to !== pendingLeave.from
            ? `between ${formatDate(pendingLeave.from)} and ${formatDate(pendingLeave.to)}`
            : `on ${formatDate(pendingLeave.from)}`}
          .
        </ConflictModal>
      )}
      {pendingDayOff && (
        <ConflictModal
          title={`Appointments booked on ${DAY_NAMES[pendingDayOff.weekday]}s`}
          conflicts={pendingDayOff.conflicts}
          note={`Turning ${DAY_NAMES[pendingDayOff.weekday]} off blocks new bookings on that day, but existing appointments will not be cancelled automatically. Please reschedule or cancel them.`}
          cancelText="Keep Day On"
          confirmText="Turn Off Anyway"
          onClose={() => setPendingDayOff(null)}
          onConfirm={confirmDayOff}
        >
          {doctor.title} {doctor.fullName} has{' '}
          <strong>{plural(pendingDayOff.conflicts.length, 'active appointment')}</strong> on upcoming{' '}
          {DAY_NAMES[pendingDayOff.weekday]}s.
        </ConflictModal>
      )}
    </ClinicPage>
  )
}

/* Lists the bookings that a leave date or day off would affect. */
function ConflictModal({ title, conflicts, note, cancelText, confirmText, onClose, onConfirm, children }) {
  return (
    <Modal
      isOpen
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {cancelText}
          </Button>
          <LinkButton variant="secondary" to="/admin/appointments">
            View Appointments
          </LinkButton>
          <Button onClick={onConfirm}>{confirmText}</Button>
        </>
      }
    >
      <p className="page-sub">{children}</p>
      <ul className="leave-conflict-list">
        {conflicts.slice(0, 4).map((a) => (
          <li key={a.id}>
            <span>
              <strong>{a.patientName}</strong> · {formatDate(a.date)}, {formatTime(a.time)}
            </span>
            <Link to={`/admin/appointments/${encodeURIComponent(a.id)}/reschedule`}>Reschedule {a.id}</Link>
          </li>
        ))}
        {conflicts.length > 4 && (
          <li className="leave-conflict-more">+ {plural(conflicts.length - 4, 'more appointment')}</li>
        )}
      </ul>
      <Feedback type="warning" message={note} />
    </Modal>
  )
}

function LeaveList({ leaves, today, conflictsFor, onRemove }) {
  const list = [...leaves].sort((a, b) => a.from.localeCompare(b.from))
  if (!list.length)
    return (
      <ul className="leave-list">
        <li className="leave-empty">No leave dates added.</li>
      </ul>
    )
  return (
    <ul className="leave-list">
      {list.map((l) => {
        const kind = l.to < today ? 'past' : l.from <= today ? 'now' : 'upcoming'
        const label = { past: 'Past', now: 'On leave now', upcoming: 'Upcoming' }[kind]
        const days = Math.round((new Date(`${l.to}T00:00:00`) - new Date(`${l.from}T00:00:00`)) / 86400000) + 1
        const conflictCount = kind !== 'past' && conflictsFor ? conflictsFor(l.from, l.to) : 0
        return (
          <li key={l.id} className={`leave-item ${kind === 'past' ? 'past' : ''}`}>
            <div className="min-w-0">
              <div className="leave-dates">
                {formatDate(l.from)}
                {l.to !== l.from ? ` – ${formatDate(l.to)}` : ''}{' '}
                <span className="muted">
                  · {days} day{days === 1 ? '' : 's'}
                </span>
              </div>
              <div className="leave-reason">{l.reason}</div>
            </div>
            {conflictCount > 0 && (
              <span className="leave-tag conflict" title="Existing active appointments on these leave dates">
                {conflictCount} appt{conflictCount === 1 ? '' : 's'}
              </span>
            )}
            <span className={`leave-tag ${kind}`}>{label}</span>
            <ActionButton
              action="delete"
              label={`Remove leave from ${formatDate(l.from)}`}
              onClick={() => onRemove(l.id)}
            />
          </li>
        )
      })}
    </ul>
  )
}

function SlotPreview({ draft, iso, today }) {
  const k = dayKey(iso)
  const d = draft.week[k]
  const heading = `${DAY_NAMES[k]}, ${formatDate(iso)}`
  const empty = (ic, text) => (
    <>
      <p className="preview-title">{heading}</p>
      <div className="slot-grid">
        <div className="slot-empty">
          <Icon name={ic} />
          {text}
        </div>
      </div>
    </>
  )

  const leave = leaveOn(draft, iso)
  if (leave) return empty('calendarOff', `On leave — ${leave.reason}`)
  if (!d.on) return empty('coffee', `${DAY_NAMES[k]} is a day off`)
  if (validateDay(d, draft.slotMinutes)) return empty('alert', `Fix ${DAY_NAMES[k]}'s times to see slots`)

  const slots = daySlots(d, draft.slotMinutes)
  const now = nowMin()
  const isToday = iso === today
  const isPast = iso < today
  return (
    <>
      <p className="preview-title">
        {heading}
        <small>
          {slots.length} slots · {draft.slotMinutes} min each
        </small>
      </p>
      <div className="slot-grid">
        {slots.map((t) => {
          const past = isPast || (isToday && t <= now)
          return (
            <div key={t} className={`slot ${past ? 'past' : ''}`} title={past ? 'Time has passed' : 'Available'}>
              {formatTime(fromMinutes(t))}
            </div>
          )
        })}
      </div>
    </>
  )
}
