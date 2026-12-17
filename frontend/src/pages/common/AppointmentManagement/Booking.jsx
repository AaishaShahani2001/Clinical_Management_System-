/* Appointment Booking & Doctor/Time Slot Selection — Oshani
   Shared by the admin and receptionist portals.

   Form state lives in one object (`form`), changed only through set(). Every change is
   re-validated on render and saved as a draft in sessionStorage, so a refresh does not
   lose a half-filled booking.

   Errors show after a field is left (blur) or after "Confirm Booking" is pressed.
   Before saving, the slot is checked again against the latest saved appointments.

   Optional query: ?doctor=DOC-0001&date=2026-12-18&time=09:30&patient=PAT-2026-0001 */

import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Button from '../../../components/common/Button.jsx'
import Checkbox from '../../../components/common/Checkbox.jsx'
import EmptyState from '../../../components/common/EmptyState.jsx'
import InputField from '../../../components/common/InputField.jsx'
import { Modal } from '../../../components/common/Overlays.jsx'
import SearchBar from '../../../components/common/SearchBar.jsx'
import Select from '../../../components/common/Select.jsx'
import Textarea from '../../../components/common/Textarea.jsx'
import ClinicPage from '../../../components/project-specific/ClinicPage.jsx'
import Icon from '../../../components/project-specific/Icon.jsx'
import LinkButton from '../../../components/project-specific/LinkButton.jsx'
import { apptEnd } from '../../../features/other-modules/appointmentStatus.js'
import {
  APPOINTMENT_TYPES,
  defaultSchedule,
  loadData,
  saveData,
  scheduleSlots,
} from '../../../features/other-modules/clinicData.js'
import useAppointmentPaths from '../../../hooks/useAppointmentPaths.js'
import {
  addDays,
  DAY_NAMES,
  dayKey,
  formatDate,
  formatPhone,
  formatTime,
  fromMinutes,
  initials,
  nowMin,
  nowStamp,
  todayISO,
  toMinutes,
} from '../../../utils/format.js'
import { showToast } from '../../../utils/showToast.jsx'
import './Booking.css'

const MAX_DAYS = 60 // how far ahead a booking can be made
const DRAFT_KEY = 'cc_booking_draft'
const CHANNELS = ['Walk-in', 'Phone', 'Online']
const PATIENT_FIELDS = ['name', 'phone', 'age', 'gender']
const ERROR_ORDER = ['name', 'phone', 'age', 'gender', 'doctor', 'slot', 'type', 'reason']
const SECTION_OF = {
  name: 'f-name',
  phone: 'f-phone',
  age: 'f-age',
  gender: 'f-gender',
  doctor: 'sec-doctor',
  slot: 'sec-slot',
  type: 'f-type',
  reason: 'f-reason',
}

const docName = (d) => (d ? `${d.title} ${d.fullName}` : '')
const daysBetween = (a, b) => Math.round((new Date(`${b}T00:00:00`) - new Date(`${a}T00:00:00`)) / 86400000)
const money = (n) => `LKR ${Number(n || 0).toLocaleString('en-LK')}`
const longDate = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
const fmt = (iso, opts) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', opts)
const clean = {
  phone: (v) => v.replace(/\D/g, '').slice(0, 10),
  age: (v) => v.replace(/\D/g, '').slice(0, 3),
  name: (v) => v.replace(/\s{2,}/g, ' '),
}

const blank = (today) => ({
  patientId: null,
  name: '',
  phone: '',
  age: '',
  gender: '',
  doctorId: null,
  date: null,
  time: null,
  windowStart: today,
  type: 'Consultation',
  reason: '',
  channel: 'Walk-in',
  sms: true,
})
const isBlank = (form, today) => JSON.stringify({ ...form, windowStart: today }) === JSON.stringify(blank(today))

/* ---------- Slot maths (plain functions of the data) ---------- */
function makeSlotTools(schedules, appointments, today) {
  const lastDate = addDays(today, MAX_DAYS)
  const schedOf = (id) => schedules[id] || defaultSchedule()

  function dayInfo(docId, date) {
    const sch = schedOf(docId)
    const leave = (sch.leaves || []).find((l) => date >= l.from && date <= l.to)
    if (leave) return { state: 'leave', leave, slots: [], free: 0 }
    const starts = scheduleSlots(sch.week[dayKey(date)], sch.slotMinutes)
    if (!starts.length) return { state: 'off', slots: [], free: 0 }
    const taken = appointments.filter((x) => x.doctorId === docId && x.date === date && x.status !== 'Cancelled')
    const now = nowMin()
    const slots = starts.map((t) => {
      const booked = taken.some(
        (o) => toMinutes(o.time) < t + sch.slotMinutes && t < toMinutes(o.time) + (o.duration || 15),
      )
      const past = date < today || (date === today && t <= now)
      return { time: fromMinutes(t), booked, past, free: !booked && !past }
    })
    return { state: 'open', slots, free: slots.filter((s) => s.free).length, sch }
  }
  function firstFree(docId, from = today) {
    for (let d = from < today ? today : from; d <= lastDate; d = addDays(d, 1)) {
      const s = dayInfo(docId, d).slots.find((x) => x.free)
      if (s) return { date: d, time: s.time }
    }
    return null
  }
  const isFree = (docId, date, time) => {
    if (!docId || !date || !time) return false
    const s = dayInfo(docId, date).slots.find((x) => x.time === time)
    return !!(s && s.free)
  }
  const weekStartFor = (date) => addDays(today, Math.floor(daysBetween(today, date) / 7) * 7)
  return { schedOf, dayInfo, firstFree, isFree, weekStartFor, lastDate }
}

/* Returning patients, from earlier appointments (latest details win). */
function patientList(appointments) {
  const map = new Map()
  ;[...appointments]
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    .forEach((a) => {
      map.set(a.patientId, {
        patientId: a.patientId,
        name: a.patientName,
        phone: a.phone,
        age: a.age,
        gender: a.gender,
        last: a.date,
      })
    })
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name))
}
function newPatientId(appointments, today) {
  const year = today.slice(0, 4)
  const max = appointments.reduce((m, a) => {
    const [, y, n] = String(a.patientId).split('-')
    return y === year ? Math.max(m, Number(n) || 0) : m
  }, 0)
  return `PAT-${year}-${String(max + 1).padStart(4, '0')}`
}

/* ---------- Validation ---------- */
function findErrors(form, doctors, appointments, tools) {
  const e = {}
  const name = form.name.trim()
  if (!name) e.name = "Enter the patient's full name"
  else if (name.length < 3) e.name = 'Name is too short'
  else if (!/^[A-Za-z][A-Za-z .'-]*$/.test(name)) e.name = 'Use letters, spaces, dots, hyphens or apostrophes only'

  if (!form.phone) e.phone = 'Enter a mobile number'
  else if (!/^07\d{8}$/.test(form.phone)) e.phone = 'Must be 10 digits and start with 07'

  if (form.age === '' || form.age === null) e.age = 'Enter the age'
  else if (!/^\d{1,3}$/.test(String(form.age)) || Number(form.age) > 120) e.age = 'Enter an age from 0 to 120'

  if (!form.gender) e.gender = 'Select a gender'

  const d = doctors.find((x) => x.id === form.doctorId)
  if (!d) e.doctor = 'Please choose a doctor'
  else if (d.status !== 'Active') e.doctor = `${docName(d)} cannot take bookings right now`

  if (!form.date || !form.time) e.slot = 'Please pick a free time slot'
  else if (!tools.isFree(form.doctorId, form.date, form.time))
    e.slot = 'That time is no longer free. Please pick another slot'
  else {
    // Same patient already booked at an overlapping time, or twice with this doctor that day
    const len = tools.schedOf(form.doctorId).slotMinutes
    const t = toMinutes(form.time)
    const same = (a) =>
      a.status !== 'Cancelled' &&
      a.date === form.date &&
      ((form.patientId && a.patientId === form.patientId) ||
        (form.phone && a.phone === form.phone && a.patientName.toLowerCase() === name.toLowerCase()))
    const clash = appointments.find(
      (a) => same(a) && toMinutes(a.time) < t + len && t < toMinutes(a.time) + (a.duration || 15),
    )
    const twice = appointments.find((a) => same(a) && a.doctorId === form.doctorId)
    if (clash) e.slot = `${name || 'This patient'} already has ${clash.id} at ${formatTime(clash.time)} that day`
    else if (twice) e.slot = `${name || 'This patient'} is already booked with this doctor that day (${twice.id})`
  }

  if (!form.type) e.type = 'Select a visit type'
  const reason = form.reason.trim()
  if (!reason) e.reason = 'Describe the reason for the visit'
  else if (reason.length < 5) e.reason = 'Add a little more detail (at least 5 characters)'
  return e
}

/* Starting form: the draft from this tab, then anything given in the URL. */
function initialForm(params, doctors, appointments, tools, today) {
  let form = blank(today)
  try {
    const draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || 'null')
    if (draft) form = { ...form, ...draft }
  } catch {
    /* ignore a broken draft */
  }

  const qDoc = doctors.find((d) => d.id === params.get('doctor'))
  if (qDoc && qDoc.status === 'Active') {
    form.doctorId = qDoc.id
    const qd = params.get('date') || ''
    const qDate = /^\d{4}-\d{2}-\d{2}$/.test(qd) && qd >= today && qd <= tools.lastDate ? qd : null
    const nx = tools.firstFree(qDoc.id, qDate || today)
    form.date = qDate && tools.dayInfo(qDoc.id, qDate).free ? qDate : nx ? nx.date : today
    form.time = tools.isFree(qDoc.id, form.date, params.get('time')) ? params.get('time') : null
  }
  if (params.get('patient')) {
    const p = patientList(appointments).find((x) => x.patientId === params.get('patient'))
    if (p)
      Object.assign(form, {
        patientId: p.patientId,
        name: p.name,
        phone: p.phone,
        age: String(p.age),
        gender: p.gender,
      })
  }
  // A drafted slot may have been taken (or passed) since
  if (form.time && !tools.isFree(form.doctorId, form.date, form.time)) form.time = null
  if (form.doctorId && (!form.date || form.date < today)) {
    const nx = tools.firstFree(form.doctorId)
    form.date = nx ? nx.date : null
  }
  form.windowStart = tools.weekStartFor(form.date || today)
  return form
}

export default function Booking() {
  const paths = useAppointmentPaths()
  const [params] = useSearchParams()
  const today = todayISO()
  const [doctors] = useState(() => loadData('doctors'))
  const [schedules] = useState(() => loadData('schedules'))
  const [appointments, setAppointments] = useState(() => loadData('appointments'))
  const tools = useMemo(() => makeSlotTools(schedules, appointments, today), [schedules, appointments, today])

  const [form, setForm] = useState(() => initialForm(params, doctors, appointments, tools, today))
  const [touched, setTouched] = useState(() => new Set())
  const [submitted, setSubmitted] = useState(false)
  const [spec, setSpec] = useState('')
  const [docSearch, setDocSearch] = useState('')
  const [ptSearch, setPtSearch] = useState('')
  const [ptOpen, setPtOpen] = useState(false)
  const [hl, setHl] = useState(-1)
  const [booked, setBooked] = useState(null) // the appointment just saved

  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const touch = (...keys) => setTouched((t) => new Set([...t, ...keys]))

  // Keep a draft on this tab
  useEffect(() => {
    if (isBlank(form, today)) sessionStorage.removeItem(DRAFT_KEY)
    else sessionStorage.setItem(DRAFT_KEY, JSON.stringify(form))
  }, [form, today])

  // Another tab booked or changed something: refresh slots
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'cc_appointments') setAppointments(loadData('appointments'))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const errors = findErrors(form, doctors, appointments, tools)
  const shown = (k) => ((submitted || touched.has(k)) && errors[k]) || ''
  const doctor = doctors.find((d) => d.id === form.doctorId)
  const patients = useMemo(() => patientList(appointments), [appointments])
  const nextPatientId = newPatientId(appointments, today)

  /* ---------- Steps ---------- */
  const steps = [
    {
      sec: 'sec-patient',
      label: 'Patient',
      ok: !PATIENT_FIELDS.some((k) => errors[k]),
      val: form.name.trim() || 'Not filled in',
    },
    { sec: 'sec-doctor', label: 'Doctor', ok: !errors.doctor, val: doctor ? docName(doctor) : 'Not chosen' },
    {
      sec: 'sec-slot',
      label: 'Date & Time',
      ok: !errors.slot,
      val: form.date && form.time ? `${formatDate(form.date)}, ${formatTime(form.time)}` : 'Not picked',
    },
    {
      sec: 'sec-visit',
      label: 'Visit Details',
      ok: !errors.type && !errors.reason,
      val: form.reason.trim() ? form.type : 'Reason needed',
    },
  ]
  const currentStep = steps.findIndex((s) => !s.ok)
  const done = steps.filter((s) => s.ok).length
  const sectionHasError = (keys) => submitted && keys.some((k) => errors[k])

  /* ---------- 1. Patient ---------- */
  const ptMatches = ptSearch.trim()
    ? patients
        .filter((p) =>
          [p.name, p.patientId, p.phone].some((s) => String(s).toLowerCase().includes(ptSearch.trim().toLowerCase())),
        )
        .slice(0, 6)
    : []
  const pickPatient = (p) => {
    setPtSearch('')
    setPtOpen(false)
    touch(...PATIENT_FIELDS)
    set({ patientId: p.patientId, name: p.name, phone: p.phone, age: String(p.age), gender: p.gender })
    showToast(`${p.name}'s details filled in`, 'success')
  }
  const ptKeyDown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!ptMatches.length) return
      setHl((h) => (h + (e.key === 'ArrowDown' ? 1 : -1) + ptMatches.length) % ptMatches.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const p = ptMatches[hl] || (ptMatches.length === 1 ? ptMatches[0] : null)
      if (p) pickPatient(p)
    } else if (e.key === 'Escape') setPtOpen(false)
  }
  const clearPatient = () => {
    setTouched((t) => new Set([...t].filter((k) => !PATIENT_FIELDS.includes(k))))
    set({ patientId: null, name: '', phone: '', age: '', gender: '' })
    document.getElementById('name')?.focus()
  }
  const patientInput = (k) => ({
    id: k,
    value: form[k],
    required: true,
    error: shown(k),
    onChange: (value) => set({ [k]: clean[k] ? clean[k](value) : value }),
    onBlur: () => touch(k),
  })

  /* ---------- 2. Doctor ---------- */
  const bookable = doctors.filter((d) => d.status !== 'Inactive')
  const specNames = [...new Set(bookable.map((d) => d.specialization))].sort()
  const nextFree = useMemo(() => {
    const map = {}
    doctors.forEach((d) => {
      map[d.id] = d.status === 'Active' ? tools.firstFree(d.id) : null
    })
    return map
  }, [doctors, tools])
  const dq = docSearch.trim().toLowerCase()
  const shownDoctors = bookable
    .filter(
      (d) =>
        (!spec || d.specialization === spec) &&
        (!dq ||
          [d.fullName, d.specialization, d.room].some((s) =>
            String(s || '')
              .toLowerCase()
              .includes(dq),
          )),
    )
    .sort(
      (a, b) =>
        (a.status === 'Active' ? 0 : 1) - (b.status === 'Active' ? 0 : 1) || a.fullName.localeCompare(b.fullName),
    )

  const chooseDoctor = (id) => {
    touch('doctor')
    if (id === form.doctorId) return
    // Keep the chosen date if the new doctor has room that day, else jump to their first free day
    const keepDate = form.date && tools.dayInfo(id, form.date).free > 0
    const nx = tools.firstFree(id, keepDate ? form.date : today)
    const date = keepDate ? form.date : nx ? nx.date : today
    const time = form.time && tools.isFree(id, date, form.time) ? form.time : null
    set({ doctorId: id, date, time, windowStart: tools.weekStartFor(date) })
  }

  /* ---------- 3. Date & time ---------- */
  const days = Array.from({ length: 7 }, (_, i) => addDays(form.windowStart, i))
  const chooseDate = (d) =>
    set({ date: d, time: form.time && tools.isFree(form.doctorId, d, form.time) ? form.time : null })

  /* ---------- Submit ---------- */
  const submit = (ev) => {
    ev.preventDefault()
    const latest = loadData('appointments') // someone may have booked in another tab
    const latestTools = makeSlotTools(schedules, latest, today)
    setAppointments(latest)
    setSubmitted(true)
    const e = findErrors(form, doctors, latest, latestTools)
    const first = ERROR_ORDER.find((k) => e[k])
    if (first) {
      const target = document.getElementById(SECTION_OF[first])
      target?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      const input = target?.querySelector('input, select, textarea')
      if (input && !['doctor', 'slot'].includes(first)) setTimeout(() => input.focus({ preventScroll: true }), 300)
      showToast(
        Object.keys(e).length === 1 ? e[first] : `Please fix ${Object.keys(e).length} things before booking`,
        'error',
      )
      return
    }

    const id = `APT-${String(latest.reduce((m, a) => Math.max(m, Number(String(a.id).split('-').pop()) || 0), 0) + 1).padStart(4, '0')}`
    const at = nowStamp()
    const appt = {
      id,
      patientName: form.name.trim(),
      gender: form.gender,
      age: Number(form.age),
      patientId: form.patientId || newPatientId(latest, today),
      phone: form.phone,
      doctorId: doctor.id,
      date: form.date,
      time: form.time,
      duration: latestTools.schedOf(doctor.id).slotMinutes,
      type: form.type,
      reason: form.reason.trim(),
      status: 'Scheduled',
      createdAt: at,
      history: [{ status: 'Scheduled', at }],
      channel: form.channel,
      smsConfirmation: form.sms,
    }
    const next = [...latest, appt].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    saveData('appointments', next)
    setAppointments(next)
    sessionStorage.removeItem(DRAFT_KEY)
    setBooked(appt)
  }

  /* ---------- Reset ---------- */
  const startOver = () => {
    setForm(blank(today))
    setTouched(new Set())
    setSubmitted(false)
    setSpec('')
    setDocSearch('')
    setPtSearch('')
    setBooked(null)
    document.getElementById('booking-steps')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
  const resetClick = () => {
    if (!isBlank(form, today) && !window.confirm('Clear everything entered so far?')) return
    startOver()
  }

  const len = doctor ? tools.schedOf(doctor.id).slotMinutes : 15
  const ptOk = !PATIENT_FIELDS.some((k) => errors[k])
  const ready = done === 4

  return (
    <ClinicPage
      scope="page-booking"
      crumbs={[{ label: 'Appointments', to: paths.list }, { label: 'Book Appointment' }]}
      title="Book an Appointment"
      subtitle="Pick the patient, a doctor and a free time slot. Fields marked * are required."
      actions={
        <Button variant="secondary" icon={<Icon name="rotate" />} onClick={resetClick}>
          Start over
        </Button>
      }
    >
      {/* Progress */}
      <ol className="steps" id="booking-steps">
        {steps.map((s, i) => (
          <li key={s.sec} className={`${s.ok ? 'done' : ''} ${i === currentStep ? 'current' : ''}`}>
            <a
              href={`#${s.sec}`}
              onClick={(e) => {
                e.preventDefault()
                document.getElementById(s.sec)?.scrollIntoView({ behavior: 'smooth' })
              }}
            >
              <span className="s-dot">{s.ok ? <Icon name="check" /> : i + 1}</span>
              <span className="s-text">
                <span className="s-label block">{s.label}</span>
                <span className="s-val block">{s.val}</span>
              </span>
            </a>
          </li>
        ))}
      </ol>

      <form className="bk-layout" noValidate onSubmit={submit}>
        <div className="bk-main">
          {/* 1. Patient */}
          <section className={`card ${sectionHasError(PATIENT_FIELDS) ? 'has-error' : ''}`} id="sec-patient">
            <div className="card-head">
              <div className="step-num">1</div>
              <div className="flex-1">
                <h2 className="card-title">Patient Details</h2>
                <p className="card-sub">Find a returning patient, or fill in a new one</p>
              </div>
              {form.patientId ? (
                <span className="pt-tag returning">
                  Returning · {form.patientId}
                  <button type="button" onClick={clearPatient}>
                    New patient instead
                  </button>
                </span>
              ) : (
                <span className="pt-tag new">New patient · {nextPatientId}</span>
              )}
            </div>
            <div className="card-body">
              <div className="pt-find">
                <SearchBar
                  autoComplete="off"
                  label="Search returning patients"
                  aria-controls="ptResults"
                  placeholder="Search returning patients by name, ID or phone..."
                  value={ptSearch}
                  onChange={(value) => {
                    setPtSearch(value)
                    setHl(-1)
                    setPtOpen(true)
                  }}
                  onKeyDown={ptKeyDown}
                  onFocus={() => setPtOpen(true)}
                  onBlur={() => setTimeout(() => setPtOpen(false), 100)}
                />
                <ul className="pt-results" id="ptResults" role="listbox" hidden={!ptOpen || !ptSearch.trim()}>
                  {ptMatches.length ? (
                    ptMatches.map((p, i) => (
                      <li key={p.patientId} role="option" aria-selected={i === hl}>
                        <button
                          type="button"
                          className={i === hl ? 'hl' : ''}
                          onMouseDown={(e) => {
                            e.preventDefault()
                            pickPatient(p)
                          }}
                        >
                          <div className="avatar">{initials(p.name)}</div>
                          <div>
                            <div className="pr-name">{p.name}</div>
                            <div className="pr-meta">
                              {p.patientId} · {formatPhone(p.phone)} · {p.age} y · last visit {formatDate(p.last)}
                            </div>
                          </div>
                        </button>
                      </li>
                    ))
                  ) : (
                    <li className="pr-empty">
                      No returning patient matches. Fill in the details below to add a new one.
                    </li>
                  )}
                </ul>
              </div>

              <div className="form-grid">
                <div id="f-name">
                  <InputField {...patientInput('name')} label="Full name" maxLength={60} autoComplete="off" />
                </div>
                <div id="f-phone">
                  <InputField
                    {...patientInput('phone')}
                    label="Mobile number"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="07XXXXXXXX"
                    autoComplete="off"
                    helperText="10 digits, starting with 07"
                  />
                </div>
                <div id="f-age">
                  <InputField
                    {...patientInput('age')}
                    label="Age"
                    type="number"
                    min="0"
                    max="120"
                    inputMode="numeric"
                  />
                </div>
                <div id="f-gender">
                  <Select
                    {...patientInput('gender')}
                    label="Gender"
                    placeholder="Select"
                    options={['Female', 'Male', 'Other']}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* 2. Doctor */}
          <section className={`card ${sectionHasError(['doctor']) ? 'has-error' : ''}`} id="sec-doctor">
            <div className="card-head">
              <div className="step-num">2</div>
              <div className="flex-1">
                <h2 className="card-title">Choose a Doctor</h2>
                <p className="card-sub">Only active doctors can be booked. The next free slot is shown on each card.</p>
              </div>
              <SearchBar
                className="doc-search"
                label="Search doctors"
                placeholder="Doctor or specialization..."
                value={docSearch}
                onChange={setDocSearch}
              />
            </div>
            <div className="card-body">
              <div className="spec-chips" role="tablist" aria-label="Specialization">
                {[
                  ['', 'All', bookable.length],
                  ...specNames.map((s) => [s, s, bookable.filter((d) => d.specialization === s).length]),
                ].map(([v, label, n]) => (
                  <button
                    type="button"
                    key={label}
                    className={`chip ${spec === v ? 'active' : ''}`}
                    role="tab"
                    aria-selected={spec === v}
                    onClick={() => setSpec(v)}
                  >
                    {label} <em>{n}</em>
                  </button>
                ))}
              </div>
              <div className="doc-grid" role="radiogroup" aria-label="Doctor">
                {shownDoctors.length ? (
                  shownDoctors.map((d) => {
                    const sel = d.id === form.doctorId
                    const nx = nextFree[d.id]
                    const leave = (tools.schedOf(d.id).leaves || []).find((l) => today >= l.from && today <= l.to)
                    let next
                    if (d.status !== 'Active')
                      next = (
                        <strong className="dc-next leave">
                          {d.status}
                          {leave ? ` until ${formatDate(leave.to)}` : ''}
                        </strong>
                      )
                    else if (!nx) next = <strong className="dc-next none">No free slots</strong>
                    else
                      next = (
                        <strong className="dc-next">
                          {nx.date === today
                            ? 'Today'
                            : nx.date === addDays(today, 1)
                              ? 'Tomorrow'
                              : formatDate(nx.date)}
                          , {formatTime(nx.time)}
                        </strong>
                      )
                    return (
                      <button
                        type="button"
                        key={d.id}
                        className={`doc-card ${sel ? 'selected' : ''}`}
                        role="radio"
                        aria-checked={sel}
                        disabled={d.status !== 'Active'}
                        onClick={() => chooseDoctor(d.id)}
                      >
                        <span className="dc-check">{sel && <Icon name="check" />}</span>
                        <span className="dc-top">
                          <span className="avatar">{initials(d.fullName)}</span>
                          <span className="min-w-0 pr-5">
                            <span className="dc-name block">{docName(d)}</span>
                            <span className="dc-spec block">
                              {d.specialization} · {d.experience} yrs
                            </span>
                          </span>
                        </span>
                        <span className="dc-facts">
                          <span>Next free{next}</span>
                          <span className="text-right">
                            Fee<strong>{money(d.fee)}</strong>
                          </span>
                        </span>
                      </button>
                    )
                  })
                ) : (
                  <div className="doc-empty">No doctors match. Try another specialization or name.</div>
                )}
              </div>
              {shown('doctor') && (
                <p className="error-text" role="alert">
                  {errors.doctor}
                </p>
              )}
            </div>
          </section>

          {/* 3. Date & time */}
          <section className={`card ${sectionHasError(['slot']) ? 'has-error' : ''}`} id="sec-slot">
            <div className="card-head">
              <div className="step-num">3</div>
              <div className="flex-1">
                <h2 className="card-title">Date &amp; Time</h2>
                <p className="card-sub">
                  {doctor
                    ? `${docName(doctor)} · ${tools.schedOf(doctor.id).slotMinutes}-minute slots · up to ${MAX_DAYS} days ahead`
                    : 'Choose a doctor first'}
                </p>
              </div>
            </div>
            <div className="card-body">
              <div className="block-head">
                <h3>Date</h3>
                <div className="week-nav">
                  <span>
                    {fmt(days[0], { day: 'numeric', month: 'short' })} –{' '}
                    {fmt(days[6], { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                  <button
                    type="button"
                    className="week-btn"
                    aria-label="Previous week"
                    disabled={form.windowStart <= today}
                    onClick={() => set({ windowStart: addDays(form.windowStart, -7) })}
                  >
                    <Icon name="chevronLeft" />
                  </button>
                  <button
                    type="button"
                    className="week-btn"
                    aria-label="Next week"
                    disabled={addDays(form.windowStart, 7) > tools.lastDate}
                    onClick={() => set({ windowStart: addDays(form.windowStart, 7) })}
                  >
                    <Icon name="chevronRight" />
                  </button>
                </div>
              </div>
              <div className="date-strip">
                {days.map((d) => {
                  const info =
                    form.doctorId && d <= tools.lastDate
                      ? tools.dayInfo(form.doctorId, d)
                      : { state: form.doctorId ? 'far' : 'none', free: 0 }
                  let tag = <span className="dp-free">{info.free} free</span>
                  if (info.state === 'none') tag = <span className="dp-free none">—</span>
                  else if (info.state === 'far') tag = <span className="dp-free none">Too far</span>
                  else if (info.state === 'leave') tag = <span className="dp-free leave">On leave</span>
                  else if (info.state === 'off') tag = <span className="dp-free none">Not working</span>
                  else if (!info.free) tag = <span className="dp-free none">Full</span>
                  return (
                    <button
                      type="button"
                      key={d}
                      className={`date-pill ${d === form.date ? 'selected' : ''} ${d === today ? 'today' : ''}`}
                      disabled={!info.free}
                      aria-pressed={d === form.date}
                      onClick={() => chooseDate(d)}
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
                <h3>
                  Available Time Slots
                  {doctor && form.date
                    ? ` · ${fmt(form.date, { weekday: 'long', day: 'numeric', month: 'long' })}`
                    : ''}
                </h3>
                <div className="slot-legend">
                  <span>
                    <i className="lg" />
                    Free
                  </span>
                  <span>
                    <i className="lg selected" />
                    Selected
                  </span>
                  <span>
                    <i className="lg booked" />
                    Booked / passed
                  </span>
                </div>
              </div>
              <SlotList
                doctor={doctor}
                form={form}
                tools={tools}
                onPick={(time) => {
                  touch('slot')
                  set({ time })
                }}
              />
              {shown('slot') && (
                <p className="error-text" role="alert">
                  {errors.slot}
                </p>
              )}
            </div>
          </section>

          {/* 4. Visit */}
          <section className={`card ${sectionHasError(['type', 'reason']) ? 'has-error' : ''}`} id="sec-visit">
            <div className="card-head">
              <div className="step-num">4</div>
              <div>
                <h2 className="card-title">Visit Details</h2>
                <p className="card-sub">Helps the doctor prepare</p>
              </div>
            </div>
            <div className="card-body">
              <div className="form-grid">
                <div id="f-type">
                  <Select
                    id="type"
                    label="Visit type"
                    required
                    value={form.type}
                    onChange={(value) => {
                      touch('type')
                      set({ type: value })
                    }}
                    options={APPOINTMENT_TYPES}
                    error={shown('type')}
                  />
                </div>
                <div>
                  <p className="field-label" id="channelLabel">
                    Booked through
                  </p>
                  <div className="seg-radio" role="radiogroup" aria-labelledby="channelLabel">
                    {CHANNELS.map((c) => (
                      <label key={c}>
                        <input
                          type="radio"
                          name="channel"
                          value={c}
                          checked={form.channel === c}
                          onChange={() => set({ channel: c })}
                        />
                        <span>{c}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="span-2" id="f-reason">
                  <Textarea
                    id="reason"
                    label="Reason for visit"
                    required
                    maxLength={200}
                    rows={3}
                    showCount
                    placeholder="e.g. Chest pain for two days"
                    value={form.reason}
                    onChange={(value) => set({ reason: value })}
                    onBlur={() => touch('reason')}
                    error={shown('reason')}
                  />
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Summary */}
        <aside className="bk-side">
          <section className="card bk-summary">
            <div className="card-head">
              <div className="card-head-icon">
                <Icon name="fileText" />
              </div>
              <div>
                <h2 className="card-title">Booking Summary</h2>
                <p className="card-sub">{done} of 4 steps done</p>
              </div>
            </div>
            <div className="card-body">
              <ul className="sum-list">
                <SumRow
                  ok={ptOk}
                  icon="user"
                  k="Patient"
                  v={ptOk ? form.name.trim() : 'Not complete'}
                  s={
                    ptOk
                      ? `${form.patientId || 'New patient'} · ${formatPhone(form.phone)} · ${form.age} y · ${form.gender}`
                      : ''
                  }
                />
                <SumRow
                  ok={!!doctor && !errors.doctor}
                  icon="stethoscope"
                  k="Doctor"
                  v={doctor ? docName(doctor) : 'Not chosen'}
                  s={doctor ? `${doctor.specialization}${doctor.room ? ` · ${doctor.room}` : ''}` : ''}
                />
                <SumRow
                  ok={!errors.slot}
                  icon="calendar"
                  k="Date & time"
                  v={form.date && form.time ? longDate(form.date) : 'Not picked'}
                  s={
                    form.date && form.time
                      ? `${formatTime(form.time)} – ${formatTime(fromMinutes(toMinutes(form.time) + len))} (${len} min)`
                      : ''
                  }
                />
                <SumRow
                  ok={!errors.type && !errors.reason}
                  icon="fileText"
                  k="Visit"
                  v={form.reason.trim() ? form.type : 'Reason needed'}
                  s={form.reason.trim() ? `${form.reason.trim()} · ${form.channel}` : ''}
                />
              </ul>
              <div className="fee">
                {doctor && (
                  <>
                    <span>Consultation fee</span>
                    <strong>
                      {money(doctor.fee)}
                      <small>Paid at the billing counter</small>
                    </strong>
                  </>
                )}
              </div>
              <Checkbox
                className="sms-check"
                checked={form.sms}
                onChange={(sms) => set({ sms })}
                label="Send SMS confirmation"
                description="To the patient's mobile number"
              />
              <div className="sum-actions">
                <Button
                  type="submit"
                  variant={ready ? 'primary' : 'secondary'}
                  icon={<Icon name="check" />}
                  className="w-full"
                >
                  {ready ? 'Confirm Booking' : `Confirm Booking (${4 - done} to go)`}
                </Button>
              </div>
              <p className="sum-note">
                {isBlank(form, today)
                  ? 'Nothing is saved until you confirm the booking.'
                  : 'Draft kept on this tab. Nothing is booked until you confirm.'}
              </p>
            </div>
          </section>
        </aside>
      </form>

      {booked && (
        <BookedModal
          appt={booked}
          doctor={doctors.find((d) => d.id === booked.doctorId)}
          paths={paths}
          onAgain={startOver}
        />
      )}
    </ClinicPage>
  )
}

function SumRow({ ok, icon, k, v, s }) {
  return (
    <li className={ok ? 'ok' : ''}>
      <div className="sum-ic">
        <Icon name={icon} size={16} />
      </div>
      <div className="min-w-0">
        <div className="sum-k">{k}</div>
        <div className={`sum-v ${ok ? '' : 'empty'}`}>{v}</div>
        {s && <div className="sum-s">{s}</div>}
      </div>
    </li>
  )
}

function SlotList({ doctor, form, tools, onPick }) {
  const empty = (title, text) => <EmptyState icon={<Icon name="calendarOff" />} title={title} description={text} />
  if (!doctor) return empty('No doctor chosen yet', 'Pick a doctor above to see their free times.')
  if (!form.date) return empty('No free days', `${docName(doctor)} has no free slots in the next ${MAX_DAYS} days.`)
  const info = tools.dayInfo(doctor.id, form.date)
  if (info.state === 'leave')
    return empty(
      `${docName(doctor)} is on leave`,
      `${info.leave.reason || 'Leave'} until ${formatDate(info.leave.to)}. Pick another date.`,
    )
  if (info.state === 'off')
    return empty(
      `${docName(doctor)} doesn't work on ${DAY_NAMES[dayKey(form.date)]}s`,
      'Pick a highlighted date above.',
    )

  const len = info.sch.slotMinutes
  const groups = [
    ['Morning', (m) => m < 12 * 60],
    ['Afternoon', (m) => m >= 12 * 60 && m < 17 * 60],
    ['Evening', (m) => m >= 17 * 60],
  ]
  return (
    <div>
      {groups.map(([name, test]) => {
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
                const cls = s.booked ? 'booked' : s.past ? 'past' : s.time === form.time ? 'selected' : ''
                const title = s.booked
                  ? 'Already booked'
                  : s.past
                    ? 'This time has passed'
                    : `${formatTime(s.time)} – ${formatTime(fromMinutes(toMinutes(s.time) + len))}`
                return (
                  <button
                    type="button"
                    key={s.time}
                    className={`slot ${cls}`}
                    title={title}
                    aria-pressed={s.time === form.time}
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
      })}
    </div>
  )
}

function BookedModal({ appt: a, doctor: d, paths, onAgain }) {
  return (
    <Modal
      isOpen
      title="Appointment booked"
      onClose={onAgain}
      footer={
        <>
          <LinkButton variant="secondary" className="mr-auto" to={paths.list}>
            Appointment list
          </LinkButton>
          <Button variant="secondary" autoFocus icon={<Icon name="plus" />} onClick={onAgain}>
            Book another
          </Button>
          <LinkButton to={paths.details(a.id)}>View appointment</LinkButton>
        </>
      }
    >
      <div className="ok-icon">
        <Icon name="checkCircle" size={28} />
      </div>
      <p className="ok-sub">
        {a.id} · {a.smsConfirmation ? `SMS confirmation will go to ${formatPhone(a.phone)}` : 'No SMS will be sent'}
      </p>
      <div className="ok-box">
        <div>
          <div className="d-label">Patient</div>
          <div className="d-value">{a.patientName}</div>
          <div className="sum-s">{a.patientId}</div>
        </div>
        <div>
          <div className="d-label">Doctor</div>
          <div className="d-value">{docName(d)}</div>
          <div className="sum-s">
            {d.specialization}
            {d.room ? ` · ${d.room}` : ''}
          </div>
        </div>
        <div>
          <div className="d-label">Date</div>
          <div className="d-value">{formatDate(a.date)}</div>
        </div>
        <div>
          <div className="d-label">Time</div>
          <div className="d-value">
            {formatTime(a.time)} – {formatTime(apptEnd(a))}
          </div>
        </div>
      </div>
    </Modal>
  )
}
