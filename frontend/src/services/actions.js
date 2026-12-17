import { update, getDb, nextId, TODAY } from './store.js'
import { fmtShort, nowTime, stamp } from '../utils/format.js'

const doctorShort = (d, id) => d.doctors.find((x) => x.id === id)?.short ?? 'Doctor'
const patientName = (d, id) => d.patients.find((x) => x.id === id)?.name ?? 'Patient'
const notify = (d, forId, title, text) =>
  d.notifications.unshift({ id: `N-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`, forId, title, text, time: 'Just now', read: false })
const activity = (d, forIds, text, sub) =>
  d.activities.unshift({ id: `A-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`, forIds, text, sub })
const pushHistory = (c, status, by) => { c.status = status; c.history.push({ status, at: stamp(), by }) }

/* ---------- Appointments ---------- */
export function bookAppointment({ patientId, doctorId, date, time, type, reason, notes = '' }) {
  let id
  update((d) => {
    id = nextId(d, 'ap', 'AP', (x) => d.appointments.some((a) => a.id === x))
    d.appointments.push({ id, patientId, doctorId, date, time, type, reason, status: 'Scheduled', notes })
    notify(d, doctorId, 'New appointment', `${patientName(d, patientId)} booked ${id} on ${fmtShort(date)} at ${time}`)
    notify(d, patientId, 'Appointment booked', `Your ${type.toLowerCase()} on ${fmtShort(date)} at ${time} is scheduled`)
    activity(d, [doctorId, patientId], `Appointment booked for ${fmtShort(date)}`, `${patientName(d, patientId)} · ${id}`)
  })
  return id
}
export function updateAppointment(id, patch) {
  update((d) => {
    const a = d.appointments.find((x) => x.id === id)
    if (a) Object.assign(a, patch)
    if (a && patch.status === 'Cancelled') {
      activity(d, [a.doctorId, a.patientId], `Appointment ${id} cancelled`, `${patientName(d, a.patientId)} · Today`)
      notify(d, a.patientId, 'Appointment cancelled', `${id} on ${fmtShort(a.date)} was cancelled`)
    }
  })
}
export function deleteAppointment(id) {
  update((d) => { d.appointments = d.appointments.filter((a) => a.id !== id) })
}
export function checkIn(id) {
  update((d) => {
    const a = d.appointments.find((x) => x.id === id)
    if (!a) return
    a.status = 'Checked in'
    notify(d, a.doctorId, 'Patient checked in', `${patientName(d, a.patientId)} is waiting for ${id}`)
  })
}

/* ---------- Consultations ---------- */
export function startConsultation(appointmentId, doctorId) {
  let cid
  update((d) => {
    const a = d.appointments.find((x) => x.id === appointmentId)
    if (!a) return
    let c = d.consultations.find((x) => x.appointmentId === appointmentId && !['Completed', 'Cancelled'].includes(x.status))
    if (!c) {
      cid = nextId(d, 'cn', 'CN', (x) => d.consultations.some((k) => k.id === x))
      c = { id: cid, appointmentId, patientId: a.patientId, doctorId, date: TODAY, time: nowTime(), type: a.type, complaint: a.notes || a.reason, symptoms: '', vitals: '', findings: '', notes: '', status: 'Scheduled', diagnosisId: null, history: [{ status: 'Scheduled', at: stamp(), by: 'Front desk' }] }
      d.consultations.push(c)
    }
    cid = c.id
    if (c.status === 'Scheduled') { pushHistory(c, 'In progress', doctorShort(d, doctorId)); c.time = nowTime(); c.date = TODAY }
    a.status = 'In progress'
    activity(d, [doctorId], `Consultation ${c.id} started`, `${patientName(d, a.patientId)} · ${nowTime()}`)
  })
  return cid
}
export function newConsultation({ patientId, doctorId, type, complaint }) {
  let cid
  update((d) => {
    cid = nextId(d, 'cn', 'CN', (x) => d.consultations.some((k) => k.id === x))
    d.consultations.push({ id: cid, appointmentId: null, patientId, doctorId, date: TODAY, time: nowTime(), type, complaint, symptoms: '', vitals: '', findings: '', notes: '', status: 'In progress', diagnosisId: null, history: [{ status: 'Scheduled', at: stamp(), by: 'Front desk' }, { status: 'In progress', at: stamp(), by: doctorShort(d, doctorId) }] })
    activity(d, [doctorId], `Consultation ${cid} started`, `${patientName(d, patientId)} · ${nowTime()}`)
  })
  return cid
}
export function saveConsultation(id, patch) {
  update((d) => { const c = d.consultations.find((x) => x.id === id); if (c) Object.assign(c, patch) })
}
export function setConsultationStatus(id, status, doctorId) {
  update((d) => {
    const c = d.consultations.find((x) => x.id === id)
    if (!c || c.status === status) return
    pushHistory(c, status, doctorShort(d, doctorId))
    const a = d.appointments.find((x) => x.id === c.appointmentId)
    if (a) {
      if (status === 'Completed') a.status = 'Completed'
      if (status === 'Cancelled') a.status = 'Cancelled'
      if (status === 'In progress') a.status = 'In progress'
    }
    if (status === 'Notes pending') notify(d, c.doctorId, 'Consultation note pending', `${id} needs diagnosis details`)
  })
}
export function saveDiagnosis(consultationId, data) {
  update((d) => {
    const c = d.consultations.find((x) => x.id === consultationId)
    if (!c) return
    let dx = d.diagnoses.find((x) => x.id === c.diagnosisId)
    if (dx) Object.assign(dx, data)
    else {
      const id = nextId(d, 'dx', 'DX', (x) => d.diagnoses.some((k) => k.id === x))
      dx = { id, consultationId, patientId: c.patientId, ...data }
      d.diagnoses.push(dx)
      c.diagnosisId = id
    }
    notify(d, c.patientId, 'Diagnosis recorded', `${data.primary} recorded by ${doctorShort(d, c.doctorId)}`)
    activity(d, [c.patientId, c.doctorId], `Diagnosis recorded: ${data.primary}`, `${patientName(d, c.patientId)} · ${fmtShort(TODAY)}`)
  })
}
export function completeConsultation(id, doctorId) {
  const c0 = getDb().consultations.find((x) => x.id === id)
  if (!c0?.diagnosisId) return { ok: false, error: 'Add a diagnosis before completing this consultation.' }
  update((d) => {
    const c = d.consultations.find((x) => x.id === id)
    pushHistory(c, 'Completed', doctorShort(d, doctorId))
    const a = d.appointments.find((x) => x.id === c.appointmentId)
    if (a) a.status = 'Completed'
    const m = /BP\s*(\d+)\s*\/\s*(\d+)/i.exec(c.vitals || '')
    const p = d.patients.find((x) => x.id === c.patientId)
    if (m && p) { p.bpTrend = [...(p.bpTrend || []).filter((t) => t.l !== 'Dec'), { l: 'Dec', v: Number(m[1]) }] }
    notify(d, c.patientId, 'Consultation completed', `${c.id} summary is available in your records`)
  })
  return { ok: true }
}

/* ---------- Prescriptions ---------- */
export function issuePrescription({ patientId, doctorId, medicine, frequency, duration, consultationId = null }) {
  let id
  update((d) => {
    id = nextId(d, 'rx', 'RX', (x) => d.prescriptions.some((k) => k.id === x))
    d.prescriptions.unshift({ id, patientId, doctorId, consultationId, medicine, frequency, duration, date: TODAY, status: 'Active' })
    notify(d, patientId, 'Prescription issued', `${id} ${medicine}`)
    activity(d, [doctorId, patientId], `Prescription ${id} issued`, `${patientName(d, patientId)} · ${nowTime()}`)
  })
  return id
}
export function setPrescriptionStatus(id, status) {
  update((d) => { const p = d.prescriptions.find((x) => x.id === id); if (p) p.status = status })
}

/* ---------- Notifications / profile ---------- */
export function markNotification(id) {
  update((d) => { const n = d.notifications.find((x) => x.id === id); if (n) n.read = true })
}
export function markAllNotifications(forId) {
  update((d) => d.notifications.forEach((n) => { if (n.forId === forId) n.read = true }))
}
export function updatePatient(id, patch) {
  update((d) => { const p = d.patients.find((x) => x.id === id); if (p) Object.assign(p, patch) })
}
