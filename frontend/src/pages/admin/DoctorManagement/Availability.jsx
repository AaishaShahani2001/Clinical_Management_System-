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

const leaveTone = {
  now: 'bg-[#FEF3C7] text-[#B45309]',
  upcoming: 'bg-[#EFF6FF] text-primary',
  past: 'bg-table-header text-muted',
}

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

function Avatar({ doctor, large = false }) {
  return (
    <div
      className={`grid place-items-center overflow-hidden rounded-full bg-[#EFF6FF] text-primary font-semibold shrink-0 ${large ? 'size-14 text-[18px]' : 'size-9 text-[13px]'}`}
    >
      {doctor.photo ? <img src={doctor.photo} alt="" className="size-full object-cover" /> : initials(doctor.fullName)}
    </div>
  )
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

      <div className="grid grid-cols-[280px_minmax(0,1fr)] items-start gap-5 max-[1100px]:grid-cols-1">
        {/* Left: doctor list */}
        <aside className="sticky border border-divider bg-white rounded-[10px] top-7 max-[1100px]:static">
          <div className="flex items-center gap-3 px-5 py-4 border-b border-divider max-[640px]:flex-wrap">
            <div>
              <h2 className="text-[16px] leading-6 font-medium">Doctors</h2>
              <p className="text-[12px] text-muted">
                {doctors.length} doctor{doctors.length === 1 ? '' : 's'}
              </p>
            </div>
          </div>
          <div className="px-4 py-3.5 border-b border-divider">
            <SearchBar
              label="Search doctors"
              placeholder="Search doctors..."
              value={searchText}
              onChange={setSearchText}
            />
          </div>
          <div className="p-2 max-h-160 overflow-y-auto max-[1100px]:max-h-65">
            {shownDoctors.length ? (
              shownDoctors.map((d) => {
                const sch = scheduleOf(d.id) // saved schedule, not the unsaved draft
                const onLeaveToday = leaveOn(sch, today)
                return (
                  <button
                    type="button"
                    key={d.id}
                    className={`flex items-center gap-3 px-3 py-2.5 border w-full rounded-[6px] text-left cursor-pointer ${d.id === selectedId ? 'border-[#BFDBFE] bg-[#EFF6FF]' : 'border-transparent hover:bg-app-background'}`}
                    onClick={() => selectDoctor(d.id)}
                  >
                    <Avatar doctor={d} />
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-[14px]">
                        {d.title} {d.fullName}
                      </div>
                      <div className="truncate text-[12px] text-muted">{d.specialization}</div>
                    </div>
                    <div className="ml-auto text-right shrink-0">
                      <StatusBadge status={onLeaveToday ? 'on-leave' : DOCTOR_BADGE[d.status]} />
                      <div className="mt-1 text-[11px] text-muted">{workingDays(sch)} days/week</div>
                    </div>
                  </button>
                )
              })
            ) : (
              <div className="px-3 py-7 text-center text-muted">No doctors match your search.</div>
            )}
          </div>
        </aside>

        {/* Right: selected doctor's schedule */}
        <div className="flex flex-col gap-5 min-w-0">
          {/* Doctor summary */}
          <section className="flex flex-wrap items-center gap-6 px-[22px] py-5 border border-divider bg-white rounded-[10px]">
            <div className="flex items-center gap-3.5 min-w-60 flex-1 max-[640px]:min-w-0">
              <Avatar doctor={doctor} large />
              <div className="min-w-0">
                <div className="text-[18px] font-bold">
                  {doctor.title} {doctor.fullName}
                </div>
                <div className="text-[12px] text-muted">
                  {doctor.specialization} · {doctor.id}
                  {doctor.room ? ` · ${doctor.room}` : ''}
                </div>
              </div>
            </div>
            <div className="flex gap-2.5 max-[640px]:flex-wrap max-[640px]:gap-2.5">
              <div className="px-3.5 py-2.5 border border-divider min-w-[110px] rounded-[6px] bg-app-background max-[640px]:min-w-[90px]">
                <div className="text-[12px] text-muted">Working days</div>
                <div className="mt-0.5 text-[18px] font-bold">{workingDays(draft)}</div>
              </div>
              <div className="px-3.5 py-2.5 border border-divider min-w-[110px] rounded-[6px] bg-app-background max-[640px]:min-w-[90px]">
                <div className="text-[12px] text-muted">Weekly hours</div>
                <div className="mt-0.5 text-[18px] font-bold">{hours}</div>
              </div>
              <div className="px-3.5 py-2.5 border border-divider min-w-[110px] rounded-[6px] bg-app-background max-[640px]:min-w-[90px]">
                <div className="text-[12px] text-muted">Slots / week</div>
                <div className="mt-0.5 text-[18px] font-bold">{totalSlots}</div>
              </div>
            </div>
            <Select
              id="slotMinutes"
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
          <section className="border border-divider bg-white rounded-[10px]">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-divider max-[640px]:flex-wrap">
              <div className="grid place-items-center size-9 rounded-[6px] bg-[#EFF6FF] text-primary shrink-0">
                <Icon name="calendar" />
              </div>
              <div className="flex-1 max-[640px]:basis-50">
                <h2 className="text-[16px] leading-6 font-medium">Weekly Schedule</h2>
                <p className="text-[12px] text-muted">Turn a day on, then set working hours and an optional break</p>
              </div>
              <Button variant="secondary" icon={<Icon name="copy" />} onClick={copyMonday}>
                Copy Monday to weekdays
              </Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="px-2 border-b border-divider h-11 bg-table-header text-left text-[13px] font-medium whitespace-nowrap first:pl-4 last:pr-4 last:text-right">
                      Day
                    </th>
                    <th className="px-2 border-b border-divider h-11 bg-table-header text-left text-[13px] font-medium whitespace-nowrap first:pl-4 last:pr-4 last:text-right">
                      Start
                    </th>
                    <th className="px-2 border-b border-divider h-11 bg-table-header text-left text-[13px] font-medium whitespace-nowrap first:pl-4 last:pr-4 last:text-right">
                      End
                    </th>
                    <th className="px-2 border-b border-divider h-11 bg-table-header text-left text-[13px] font-medium whitespace-nowrap first:pl-4 last:pr-4 last:text-right">
                      Break start
                    </th>
                    <th className="px-2 border-b border-divider h-11 bg-table-header text-left text-[13px] font-medium whitespace-nowrap first:pl-4 last:pr-4 last:text-right">
                      Break end
                    </th>
                    <th className="text-right px-2 border-b border-divider h-11 bg-table-header text-left text-[13px] font-medium whitespace-nowrap first:pl-4 last:pr-4 last:text-right">
                      Slots
                    </th>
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
                            <span className="text-muted font-medium">Day off</span>
                            <small className="block text-[11px] font-medium text-danger">
                              {offConflicts} appt{offConflicts === 1 ? '' : 's'}
                            </small>
                          </>
                        ) : (
                          <span className="text-muted font-medium">Day off</span>
                        )
                    } else if (err) slotsCell = '—'
                    else
                      slotsCell = (
                        <>
                          {daySlots(d, slotMinutes).length} slots
                          <small className="block text-[11px] font-medium text-muted">
                            {Math.floor(mins / 60)}h {mins % 60 ? `${mins % 60}m` : ''}
                          </small>
                        </>
                      )

                    return (
                      <Fragment key={k}>
                        <tr data-row={k}>
                          <td
                            className={`p-2 tabular-nums first:pl-4 last:pr-4 [tr+tr_&]:border-t [tr+tr_&]:border-t-divider ${d.on ? '' : 'not-first:opacity-50'}`}
                          >
                            <Toggle
                              className="flex! items-center! gap-2! min-w-31! font-semibold!"
                              checked={d.on}
                              label={DAY_NAMES[k]}
                              onChange={(on) => toggleDay(k, on)}
                            />
                            {k === todayKey && (
                              <span className="px-[7px] py-0.5 ml-1.5 rounded-full bg-[#EFF6FF] text-primary text-[11px] font-semibold">
                                Today
                              </span>
                            )}
                          </td>
                          {TIME_FIELDS.map((field) => (
                            <td
                              key={field}
                              className={`p-2 tabular-nums first:pl-4 last:pr-4 [tr+tr_&]:border-t [tr+tr_&]:border-t-divider ${d.on ? '' : 'not-first:opacity-50'}`}
                            >
                              <TimePicker
                                className="[&_input]:w-24 [&_input]:text-[13px]! [&>div]:h-9 [&>div]:px-2 [&>div>svg]:hidden"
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
                          <td
                            className={`p-2 tabular-nums text-right font-semibold whitespace-nowrap first:pl-4 last:pr-4 [tr+tr_&]:border-t [tr+tr_&]:border-t-divider ${d.on ? '' : 'not-first:opacity-50'}`}
                          >
                            {slotsCell}
                          </td>
                        </tr>
                        <tr hidden={!err}>
                          <td
                            colSpan={6}
                            className="px-5 pb-2.5 tabular-nums h-auto text-danger text-[12px] first:pl-4 last:pr-4 [tr+tr_&]:border-t-divider"
                          >
                            {err ? err.msg : ''}
                          </td>
                        </tr>
                      </Fragment>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <div className="grid grid-cols-2 items-start gap-5 max-[1350px]:grid-cols-1">
            {/* Leave dates */}
            <section className="border border-divider bg-white rounded-[10px]">
              <div className="flex items-center gap-3 px-5 py-4 border-b border-divider max-[640px]:flex-wrap">
                <div className="grid place-items-center size-9 rounded-[6px] bg-[#FEF3C7] text-[#B45309] shrink-0">
                  <Icon name="calendarOff" />
                </div>
                <div>
                  <h2 className="text-[16px] leading-6 font-medium">Leave &amp; Unavailable Dates</h2>
                  <p className="text-[12px] text-muted">No appointments can be booked on these dates</p>
                </div>
              </div>
              <div className="p-5 max-[640px]:p-3.5">
                <form className="grid grid-cols-2 gap-3.5 max-[640px]:grid-cols-1" noValidate onSubmit={addLeave}>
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
                  <div className="flex gap-2.5 col-span-2 max-[640px]:col-auto">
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
                    <p className="-mt-1 text-[13px] text-danger col-span-2 max-[640px]:col-auto" role="alert">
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
            <section className="border border-divider bg-white rounded-[10px]">
              <div className="flex items-center gap-3 px-5 py-4 border-b border-divider max-[640px]:flex-wrap">
                <div className="grid place-items-center size-9 rounded-[6px] bg-[#EFF6FF] text-primary shrink-0">
                  <Icon name="clock" />
                </div>
                <div className="flex-1 max-[640px]:basis-50">
                  <h2 className="text-[16px] leading-6 font-medium">Time Slot Preview</h2>
                  <p className="text-[12px] text-muted">Slots patients will see</p>
                </div>
                <DatePicker
                  className="w-40 h-[38px]"
                  aria-label="Preview date"
                  value={previewDate}
                  onChange={setPreviewDate}
                />
              </div>
              <div className="p-5 max-[640px]:p-3.5">
                <SlotPreview draft={draft} iso={previewDate || today} today={today} />
              </div>
            </section>
          </div>

          {/* Save bar */}
          <div className="sticky flex items-center justify-between px-[22px] py-3.5 border border-divider bg-white rounded-[10px] bottom-4 z-5 max-[640px]:flex-wrap max-[640px]:gap-2.5">
            <span
              className={`flex items-center gap-2 text-[13px] ${dirty ? 'text-[#B45309] font-semibold' : 'text-muted'}`}
            >
              {dirty ? (
                <>
                  <span className="size-2 rounded-full bg-current" />
                  You have unsaved changes
                </>
              ) : (
                <>
                  <Icon name="checkCircle" size={16} /> All changes saved
                </>
              )}
            </span>
            <div className="flex flex-wrap items-center gap-2.5">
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
      <p className="mt-1 text-muted leading-[1.6]">{children}</p>
      <ul className="my-3.5 border border-divider overflow-hidden rounded-[6px]">
        {conflicts.slice(0, 4).map((a) => (
          <li
            key={a.id}
            className="flex items-center justify-between gap-2.5 px-3 py-[9px] text-[13px] bg-app-background not-first:border-t not-first:border-t-divider"
          >
            <span>
              <strong>{a.patientName}</strong> · {formatDate(a.date)}, {formatTime(a.time)}
            </span>
            <Link
              to={`/admin/appointments/${encodeURIComponent(a.id)}/reschedule`}
              className="text-primary font-semibold whitespace-nowrap hover:underline"
            >
              Reschedule {a.id}
            </Link>
          </li>
        ))}
        {conflicts.length > 4 && (
          <li className="flex items-center justify-center gap-2.5 px-3 py-[9px] text-[12px] bg-app-background text-muted not-first:border-t not-first:border-t-divider">
            + {plural(conflicts.length - 4, 'more appointment')}
          </li>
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
      <ul className="flex flex-col gap-2.5 mt-[18px]">
        <li className="p-[18px] mt-[18px] border border-dashed border-input-border text-center text-muted rounded-[6px] text-[13px]">
          No leave dates added.
        </li>
      </ul>
    )
  return (
    <ul className="flex flex-col gap-2.5 mt-[18px]">
      {list.map((l) => {
        const kind = l.to < today ? 'past' : l.from <= today ? 'now' : 'upcoming'
        const label = { past: 'Past', now: 'On leave now', upcoming: 'Upcoming' }[kind]
        const days = Math.round((new Date(`${l.to}T00:00:00`) - new Date(`${l.from}T00:00:00`)) / 86400000) + 1
        const conflictCount = kind !== 'past' && conflictsFor ? conflictsFor(l.from, l.to) : 0
        return (
          <li
            key={l.id}
            className={`flex items-center gap-3 px-3.5 py-3 border border-divider rounded-[6px] ${kind === 'past' ? 'opacity-60' : ''}`}
          >
            <div className="min-w-0">
              <div className="font-semibold text-[13px]">
                {formatDate(l.from)}
                {l.to !== l.from ? ` – ${formatDate(l.to)}` : ''}{' '}
                <span className="text-muted font-medium">
                  · {days} day{days === 1 ? '' : 's'}
                </span>
              </div>
              <div className="mt-0.5 text-[12px] text-muted">{l.reason}</div>
            </div>
            {conflictCount > 0 && (
              <span
                className="px-2 py-0.5 text-[11px] font-semibold rounded-full whitespace-nowrap bg-danger-light text-danger"
                title="Existing active appointments on these leave dates"
              >
                {conflictCount} appt{conflictCount === 1 ? '' : 's'}
              </span>
            )}
            <span className={`px-2 py-0.5 text-[11px] font-semibold rounded-full whitespace-nowrap ${leaveTone[kind]}`}>
              {label}
            </span>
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
      <p className="mb-3 font-semibold">{heading}</p>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(86px,1fr))] gap-2 max-h-65 overflow-y-auto">
        <div className="flex flex-col items-center gap-2 p-6 col-span-full text-muted text-center">
          <Icon name={ic} className="size-7 text-muted" />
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
      <p className="mb-3 font-semibold">
        {heading}
        <small className="ml-1.5 font-medium text-muted">
          {slots.length} slots · {draft.slotMinutes} min each
        </small>
      </p>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(86px,1fr))] gap-2 max-h-65 overflow-y-auto">
        {slots.map((t) => {
          const past = isPast || (isToday && t <= now)
          return (
            <div
              key={t}
              className={`grid place-items-center border h-[34px] rounded-[6px] text-[12px] font-semibold ${past ? 'border-divider bg-app-background text-muted line-through' : 'border-[#BFDBFE] bg-[#EFF6FF] text-primary'}`}
              title={past ? 'Time has passed' : 'Available'}
            >
              {formatTime(fromMinutes(t))}
            </div>
          )
        })}
      </div>
    </>
  )
}
