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

const slotTone = {
  booked: 'border-divider bg-table-header text-muted cursor-not-allowed line-through enabled:hover:border-primary',
  past: 'border-divider bg-table-header text-muted cursor-not-allowed enabled:hover:border-primary',
  selected: 'border-primary bg-primary text-white cursor-pointer',
  '': 'border-input-border bg-white text-body-text cursor-pointer enabled:hover:border-primary',
}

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
      <ol className="grid grid-cols-4 gap-3 mb-5 max-[1280px]:grid-cols-2" id="booking-steps">
        {steps.map((s, i) => (
          <li key={s.sec}>
            <a
              href={`#${s.sec}`}
              onClick={(e) => {
                e.preventDefault()
                document.getElementById(s.sec)?.scrollIntoView({ behavior: 'smooth' })
              }}
              className={`flex items-center gap-2.5 px-3.5 py-3 border rounded-[10px] bg-white ${i === currentStep ? 'border-primary shadow-[0_0_0_3px_rgba(37,99,235,0.1)]' : 'border-divider hover:border-input-border'}`}
            >
              <span
                className={`grid place-items-center size-7 rounded-full shrink-0 font-bold text-[13px] ${s.ok ? (i === currentStep ? 'bg-primary text-white' : 'bg-success text-white') : i === currentStep ? 'bg-primary text-white' : 'bg-table-header text-muted'}`}
              >
                {s.ok ? <Icon name="check" className="size-[15px]" /> : i + 1}
              </span>
              <span className="min-w-0">
                <span className="block font-semibold text-[13px]">{s.label}</span>
                <span className="block truncate text-[12px] text-muted">{s.val}</span>
              </span>
            </a>
          </li>
        ))}
      </ol>

      <form
        className="grid grid-cols-[minmax(0,1fr)_380px] items-start gap-5 max-[1280px]:grid-cols-1"
        noValidate
        onSubmit={submit}
      >
        <div className="flex flex-col gap-5 min-w-0">
          {/* 1. Patient */}
          <section
            className={`border bg-white rounded-[10px] ${sectionHasError(PATIENT_FIELDS) ? 'border-[#FCA5A5]' : 'border-divider'}`}
            id="sec-patient"
          >
            <div className="flex items-center gap-3 px-5 py-4 border-b border-divider max-[640px]:flex-wrap">
              <div className="grid place-items-center size-8 rounded-full bg-[#EFF6FF] text-primary font-bold shrink-0">
                1
              </div>
              <div className="flex-1 max-[640px]:basis-50">
                <h2 className="text-[16px] leading-6 font-medium">Patient Details</h2>
                <p className="text-[12px] text-muted">Find a returning patient, or fill in a new one</p>
              </div>
              {form.patientId ? (
                <span className="px-2.5 py-1 text-[12px] font-semibold rounded-full whitespace-nowrap bg-[#EFF6FF] text-primary">
                  Returning · {form.patientId}
                  <button
                    type="button"
                    onClick={clearPatient}
                    className="ml-1.5 text-[inherit] underline cursor-pointer"
                  >
                    New patient instead
                  </button>
                </span>
              ) : (
                <span className="px-2.5 py-1 text-[12px] font-semibold rounded-full whitespace-nowrap bg-[#DCFCE7] text-success-strong">
                  New patient · {nextPatientId}
                </span>
              )}
            </div>
            <div className="p-5 max-[640px]:p-3.5">
              <div className="relative mb-5">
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
                <ul
                  className="absolute p-1 border border-divider z-15 left-0 right-0 top-[calc(100%_+_4px)] bg-white rounded-[6px] shadow-[0_12px_28px_rgba(15,23,42,0.12)] max-h-70 overflow-y-auto"
                  id="ptResults"
                  role="listbox"
                  hidden={!ptOpen || !ptSearch.trim()}
                >
                  {ptMatches.length ? (
                    ptMatches.map((p, i) => (
                      <li key={p.patientId} role="option" aria-selected={i === hl}>
                        <button
                          type="button"
                          className={`flex items-center gap-2.5 px-2.5 py-2 w-full rounded-[6px] text-left cursor-pointer ${i === hl ? 'bg-[#EFF6FF]' : 'hover:bg-[#EFF6FF]'}`}
                          onMouseDown={(e) => {
                            e.preventDefault()
                            pickPatient(p)
                          }}
                        >
                          <div className="grid place-items-center size-8 overflow-hidden rounded-full bg-[#EFF6FF] text-primary font-semibold text-[12px] shrink-0">
                            {initials(p.name)}
                          </div>
                          <div>
                            <div className="font-semibold">{p.name}</div>
                            <div className="text-[12px] text-muted">
                              {p.patientId} · {formatPhone(p.phone)} · {p.age} y · last visit {formatDate(p.last)}
                            </div>
                          </div>
                        </button>
                      </li>
                    ))
                  ) : (
                    <li className="p-3 text-muted text-[13px]">
                      No returning patient matches. Fill in the details below to add a new one.
                    </li>
                  )}
                </ul>
              </div>

              <div className="grid grid-cols-2 items-start gap-x-5 gap-y-[18px] max-[640px]:grid-cols-1 max-[760px]:grid-cols-1">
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
          <section
            className={`border bg-white rounded-[10px] ${sectionHasError(['doctor']) ? 'border-[#FCA5A5]' : 'border-divider'}`}
            id="sec-doctor"
          >
            <div className="flex items-center gap-3 px-5 py-4 border-b border-divider max-[640px]:flex-wrap">
              <div className="grid place-items-center size-8 rounded-full bg-[#EFF6FF] text-primary font-bold shrink-0">
                2
              </div>
              <div className="flex-1 max-[640px]:basis-50">
                <h2 className="text-[16px] leading-6 font-medium">Choose a Doctor</h2>
                <p className="text-[12px] text-muted">
                  Only active doctors can be booked. The next free slot is shown on each card.
                </p>
              </div>
              <SearchBar
                className="w-65! max-[760px]:w-full!"
                label="Search doctors"
                placeholder="Doctor or specialization..."
                value={docSearch}
                onChange={setDocSearch}
              />
            </div>
            <div className="p-5 max-[640px]:p-3.5">
              <div className="flex flex-wrap gap-2 mb-4" role="tablist" aria-label="Specialization">
                {[
                  ['', 'All', bookable.length],
                  ...specNames.map((s) => [s, s, bookable.filter((d) => d.specialization === s).length]),
                ].map(([v, label, n]) => (
                  <button
                    type="button"
                    key={label}
                    className={`inline-flex items-center gap-1.5 px-3 border h-8 rounded-full font-medium! text-[13px]! cursor-pointer ${spec === v ? 'border-primary bg-primary text-white' : 'border-input-border bg-white text-muted hover:border-primary hover:text-primary'}`}
                    role="tab"
                    aria-selected={spec === v}
                    onClick={() => setSpec(v)}
                  >
                    {label} <em className="not-italic text-[11px] opacity-75">{n}</em>
                  </button>
                ))}
              </div>
              <div
                className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3"
                role="radiogroup"
                aria-label="Doctor"
              >
                {shownDoctors.length ? (
                  shownDoctors.map((d) => {
                    const sel = d.id === form.doctorId
                    const nx = nextFree[d.id]
                    const leave = (tools.schedOf(d.id).leaves || []).find((l) => today >= l.from && today <= l.to)
                    let next
                    if (d.status !== 'Active')
                      next = (
                        <strong className="block text-[13px] font-semibold text-[#B45309]">
                          {d.status}
                          {leave ? ` until ${formatDate(leave.to)}` : ''}
                        </strong>
                      )
                    else if (!nx)
                      next = <strong className="block text-[13px] font-semibold text-muted">No free slots</strong>
                    else
                      next = (
                        <strong className="block text-[13px] font-semibold text-success-strong">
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
                        className={`relative flex flex-col gap-3 p-3.5 border rounded-[10px] text-left cursor-pointer transition-[border-color,box-shadow] duration-150 disabled:bg-app-background disabled:cursor-not-allowed disabled:opacity-75 ${sel ? 'border-primary bg-[#F8FBFF] shadow-[0_0_0_3px_rgba(37,99,235,0.12)]' : 'border-divider bg-white enabled:hover:border-primary'}`}
                        role="radio"
                        aria-checked={sel}
                        disabled={d.status !== 'Active'}
                        onClick={() => chooseDoctor(d.id)}
                      >
                        <span
                          className={`absolute grid place-items-center size-[22px] border-2 top-3 right-3 rounded-full text-white ${sel ? 'border-primary bg-primary' : 'border-input-border'}`}
                        >
                          {sel && <Icon name="check" className="size-[13px] stroke-3" />}
                        </span>
                        <span className="flex items-center gap-3">
                          <span className="grid place-items-center size-11 overflow-hidden rounded-full bg-[#EFF6FF] text-primary font-semibold text-[13px] shrink-0">
                            {initials(d.fullName)}
                          </span>
                          <span className="min-w-0 pr-5">
                            <span className="block font-semibold">{docName(d)}</span>
                            <span className="block mt-px text-[12px] text-muted">
                              {d.specialization} · {d.experience} yrs
                            </span>
                          </span>
                        </span>
                        <span className="flex justify-between gap-2 pt-2.5 border-t border-divider text-[12px] text-muted">
                          <span>Next free{next}</span>
                          <span className="text-right">
                            Fee
                            <strong className="block text-body-text text-[13px] font-semibold">{money(d.fee)}</strong>
                          </span>
                        </span>
                      </button>
                    )
                  })
                ) : (
                  <div className="p-7 border border-dashed border-input-border col-span-full text-center text-muted rounded-[10px]">
                    No doctors match. Try another specialization or name.
                  </div>
                )}
              </div>
              {shown('doctor') && (
                <p className="mt-2 text-[13px] text-danger" role="alert">
                  {errors.doctor}
                </p>
              )}
            </div>
          </section>

          {/* 3. Date & time */}
          <section
            className={`border bg-white rounded-[10px] ${sectionHasError(['slot']) ? 'border-[#FCA5A5]' : 'border-divider'}`}
            id="sec-slot"
          >
            <div className="flex items-center gap-3 px-5 py-4 border-b border-divider max-[640px]:flex-wrap">
              <div className="grid place-items-center size-8 rounded-full bg-[#EFF6FF] text-primary font-bold shrink-0">
                3
              </div>
              <div className="flex-1 max-[640px]:basis-50">
                <h2 className="text-[16px] leading-6 font-medium">Date &amp; Time</h2>
                <p className="text-[12px] text-muted">
                  {doctor
                    ? `${docName(doctor)} · ${tools.schedOf(doctor.id).slotMinutes}-minute slots · up to ${MAX_DAYS} days ahead`
                    : 'Choose a doctor first'}
                </p>
              </div>
            </div>
            <div className="p-5 max-[640px]:p-3.5">
              <div className="flex items-center justify-between gap-3 mt-6 mb-3">
                <h3 className="text-[14px] font-semibold">Date</h3>
                <div className="flex items-center gap-1.5 text-[13px] text-muted">
                  <span className="mr-1.5 font-medium">
                    {fmt(days[0], { day: 'numeric', month: 'short' })} –{' '}
                    {fmt(days[6], { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                  <button
                    type="button"
                    aria-label="Previous week"
                    disabled={form.windowStart <= today}
                    onClick={() => set({ windowStart: addDays(form.windowStart, -7) })}
                  >
                    <Icon name="chevronLeft" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next week"
                    disabled={addDays(form.windowStart, 7) > tools.lastDate}
                    onClick={() => set({ windowStart: addDays(form.windowStart, 7) })}
                  >
                    <Icon name="chevronRight" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-7 gap-2.5 max-[760px]:grid-cols-4">
                {days.map((d) => {
                  const info =
                    form.doctorId && d <= tools.lastDate
                      ? tools.dayInfo(form.doctorId, d)
                      : { state: form.doctorId ? 'far' : 'none', free: 0 }
                  let tag = (
                    <span className="px-2 py-0.5 mt-1.5 text-[11px] font-semibold rounded-full bg-[#DCFCE7] text-success-strong whitespace-nowrap">
                      {info.free} free
                    </span>
                  )
                  if (info.state === 'none')
                    tag = (
                      <span className="px-2 py-0.5 mt-1.5 text-[11px] font-semibold rounded-full bg-table-header text-muted whitespace-nowrap">
                        —
                      </span>
                    )
                  else if (info.state === 'far')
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
                      className={`group relative flex flex-col items-center gap-0.5 px-1.5 py-2.5 border rounded-[10px] cursor-pointer transition-[border-color,box-shadow] duration-150 disabled:cursor-not-allowed ${d === form.date ? 'border-primary bg-[#EFF6FF] shadow-[0_0_0_3px_rgba(37,99,235,0.12)]' : 'border-divider bg-white enabled:hover:border-primary disabled:bg-app-background'} ${d === today ? "after:absolute after:px-1.5 after:py-0 after:content-['Today'] after:-top-2 after:left-1/2 after:-translate-x-1/2 after:rounded-full after:bg-body-text after:text-white after:text-[10px]! after:font-semibold! after:leading-4!" : ''}`}
                      disabled={!info.free}
                      aria-pressed={d === form.date}
                      onClick={() => chooseDate(d)}
                    >
                      <span className="text-[12px] text-muted font-medium uppercase tracking-[0.03em]">
                        {fmt(d, { weekday: 'short' })}
                      </span>
                      <span
                        className={`text-[20px] font-bold leading-[1.2] ${d === form.date ? 'text-primary' : 'group-disabled:text-muted'}`}
                      >
                        {fmt(d, { day: 'numeric' })}
                      </span>
                      <span className="text-[12px] text-muted">{fmt(d, { month: 'short' })}</span>
                      {tag}
                    </button>
                  )
                })}
              </div>

              <div className="flex items-center justify-between gap-3 mt-6 mb-3">
                <h3 className="text-[14px] font-semibold">
                  Available Time Slots
                  {doctor && form.date
                    ? ` · ${fmt(form.date, { weekday: 'long', day: 'numeric', month: 'long' })}`
                    : ''}
                </h3>
                <div className="flex gap-3.5 text-[12px] text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <i className="size-3 border border-input-border rounded-[3px] bg-white" />
                    Free
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <i className="size-3 border border-primary rounded-[3px] bg-primary" />
                    Selected
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <i className="size-3 border border-divider rounded-[3px] bg-table-header" />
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
                <p className="mt-2 text-[13px] text-danger" role="alert">
                  {errors.slot}
                </p>
              )}
            </div>
          </section>

          {/* 4. Visit */}
          <section
            className={`border bg-white rounded-[10px] ${sectionHasError(['type', 'reason']) ? 'border-[#FCA5A5]' : 'border-divider'}`}
            id="sec-visit"
          >
            <div className="flex items-center gap-3 px-5 py-4 border-b border-divider max-[640px]:flex-wrap">
              <div className="grid place-items-center size-8 rounded-full bg-[#EFF6FF] text-primary font-bold shrink-0">
                4
              </div>
              <div>
                <h2 className="text-[16px] leading-6 font-medium">Visit Details</h2>
                <p className="text-[12px] text-muted">Helps the doctor prepare</p>
              </div>
            </div>
            <div className="p-5 max-[640px]:p-3.5">
              <div className="grid grid-cols-2 items-start gap-x-5 gap-y-[18px] max-[640px]:grid-cols-1 max-[760px]:grid-cols-1">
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
                  <p className="text-[13px] font-medium leading-5" id="channelLabel">
                    Booked through
                  </p>
                  <div
                    className="inline-flex items-center gap-1 p-[3px] border border-input-border rounded-[6px] bg-white h-[42px]"
                    role="radiogroup"
                    aria-labelledby="channelLabel"
                  >
                    {CHANNELS.map((c) => (
                      <label key={c}>
                        <input
                          type="radio"
                          name="channel"
                          value={c}
                          checked={form.channel === c}
                          onChange={() => set({ channel: c })}
                          className="peer absolute opacity-0 pointer-events-none"
                        />
                        <span className="inline-flex items-center px-3 h-8 rounded-[6px] text-[13px] font-medium text-muted cursor-pointer peer-checked:bg-[#EFF6FF] peer-checked:font-semibold peer-checked:text-primary peer-focus-visible:shadow-[0_0_0_2px_#2563eb]">
                          {c}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="col-span-2 max-[640px]:col-auto max-[760px]:col-auto" id="f-reason">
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
        <aside className="sticky top-5 max-[1280px]:static">
          <section className="border border-divider bg-white rounded-[10px]">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-divider max-[640px]:flex-wrap">
              <div className="grid place-items-center size-9 rounded-[6px] bg-[#EFF6FF] text-primary shrink-0">
                <Icon name="fileText" />
              </div>
              <div>
                <h2 className="text-[16px] leading-6 font-medium">Booking Summary</h2>
                <p className="text-[12px] text-muted">{done} of 4 steps done</p>
              </div>
            </div>
            <div className="p-5 max-[640px]:p-3.5">
              <ul className="flex flex-col">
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
              <div className="flex items-baseline justify-between pt-3.5 pb-1">
                {doctor && (
                  <>
                    <span className="text-muted text-[13px]">Consultation fee</span>
                    <strong className="text-[18px]">
                      {money(doctor.fee)}
                      <small className="block text-[11px] text-muted font-normal text-right">
                        Paid at the billing counter
                      </small>
                    </strong>
                  </>
                )}
              </div>
              <Checkbox
                checked={form.sms}
                onChange={(sms) => set({ sms })}
                label="Send SMS confirmation"
                description="To the patient's mobile number"
              />
              <div className="flex flex-col gap-2 mt-4">
                <Button
                  type="submit"
                  variant={ready ? 'primary' : 'secondary'}
                  icon={<Icon name="check" />}
                  className="w-full"
                >
                  {ready ? 'Confirm Booking' : `Confirm Booking (${4 - done} to go)`}
                </Button>
              </div>
              <p className="mt-3.5 text-[12px] text-muted leading-[1.5]">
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
    <li className="flex gap-3 py-3 border-b border-divider first:pt-0">
      <div
        className={`grid place-items-center size-[34px] rounded-[6px] shrink-0 ${ok ? 'bg-[#EFF6FF] text-primary' : 'bg-table-header text-muted'}`}
      >
        <Icon name={icon} size={16} />
      </div>
      <div className="min-w-0">
        <div className="text-[12px] text-muted">{k}</div>
        <div className={`mt-px ${ok ? 'font-semibold' : 'font-medium text-muted italic'}`}>{v}</div>
        {s && <div className="mt-px text-[12px] text-muted">{s}</div>}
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
          <div className="not-first:mt-3.5" key={name}>
            <div className="flex items-center gap-2 mb-2 text-[12px] font-semibold text-muted">
              {name}{' '}
              <em className="not-italic font-medium text-muted">
                {list.filter((s) => s.free).length} of {list.length} free
              </em>
            </div>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2">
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
                    className={`border h-[38px] rounded-[6px] font-semibold! text-[13px]! enabled:hover:text-primary ${slotTone[cls]}`}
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
      <div className="grid place-items-center size-14 mx-auto mb-3.5 rounded-full bg-[#DCFCE7] text-success">
        <Icon name="checkCircle" size={28} />
      </div>
      <p className="mt-1 text-center text-muted">
        {a.id} · {a.smsConfirmation ? `SMS confirmation will go to ${formatPhone(a.phone)}` : 'No SMS will be sent'}
      </p>
      <div className="grid grid-cols-2 gap-x-4 gap-y-3 p-3.5 mt-[18px] border border-divider rounded-[6px] bg-app-background">
        <div>
          <div className="text-[12px] text-muted">Patient</div>
          <div className="mt-0.5 font-medium">{a.patientName}</div>
          <div className="mt-px text-[12px] text-muted">{a.patientId}</div>
        </div>
        <div>
          <div className="text-[12px] text-muted">Doctor</div>
          <div className="mt-0.5 font-medium">{docName(d)}</div>
          <div className="mt-px text-[12px] text-muted">
            {d.specialization}
            {d.room ? ` · ${d.room}` : ''}
          </div>
        </div>
        <div>
          <div className="text-[12px] text-muted">Date</div>
          <div className="mt-0.5 font-medium">{formatDate(a.date)}</div>
        </div>
        <div>
          <div className="text-[12px] text-muted">Time</div>
          <div className="mt-0.5 font-medium">
            {formatTime(a.time)} – {formatTime(apptEnd(a))}
          </div>
        </div>
      </div>
    </Modal>
  )
}
