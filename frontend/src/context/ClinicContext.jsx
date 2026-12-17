import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import {
  emptyDiagnosis, emptyForm, seedAppointments, seedConsultations, seedDoctorNotifications,
  seedHistory, seedPatientNotifications, TODAY_SHORT,
} from '../data/mockData.js'
import { nowStamp } from '../utils/helpers.js'

const ClinicContext = createContext(null)

export function ClinicProvider({ children }) {
  const [appointments, setAppointments] = useState(seedAppointments)
  const [consultations, setConsultations] = useState(seedConsultations)
  const [doctorNotifications, setDoctorNotifications] = useState(seedDoctorNotifications)
  const [patientNotifications, setPatientNotifications] = useState(seedPatientNotifications)

  // ---- appointments ----
  const updateAppointment = useCallback((id, patch) => {
    setAppointments((list) => list.map((a) => (a.id === id ? { ...a, ...patch } : a)))
  }, [])
  const deleteAppointment = useCallback((id) => {
    setAppointments((list) => list.filter((a) => a.id !== id))
  }, [])

  // ---- consultations ----
  const getConsultation = useCallback((id) => consultations.find((c) => c.id === id), [consultations])

  const startConsultation = useCallback((appointment, doctorName) => {
    const existing = consultations.find((c) => c.appointmentId === appointment.id && c.status !== 'Cancelled')
    if (existing) return existing.id
    const id = `CN-${3314 + consultations.filter((c) => Number(c.id.split('-')[1]) >= 3314).length}`
    const stamp = nowStamp()
    const created = {
      id, appointmentId: appointment.id, patient: appointment.patient, patientId: appointment.patientId,
      started: stamp, status: 'In progress', doctor: doctorName,
      form: { ...emptyForm, date: `${TODAY_SHORT} · ${stamp.split('· ')[1]}`, type: appointment.type, chiefComplaint: appointment.reason },
      diagnosis: null,
      history: [{ status: 'In progress', time: stamp, by: doctorName }],
    }
    setConsultations((list) => [created, ...list])
    return id
  }, [consultations])

  const createWalkIn = useCallback((patient, patientId, doctorName) => {
    const id = `CN-${3314 + consultations.filter((c) => Number(c.id.split('-')[1]) >= 3314).length}`
    const stamp = nowStamp()
    setConsultations((list) => [{
      id, appointmentId: null, patient, patientId, started: stamp, status: 'In progress', doctor: doctorName,
      form: { ...emptyForm, date: `${TODAY_SHORT} · ${stamp.split('· ')[1]}` }, diagnosis: null,
      history: [{ status: 'In progress', time: stamp, by: doctorName }],
    }, ...list])
    return id
  }, [consultations])

  const setConsultationStatus = useCallback((id, status, by = 'Dr. N. Perera') => {
    setConsultations((list) => list.map((c) => {
      if (c.id !== id) return c
      return { ...c, status, history: [...c.history, { status, time: nowStamp(), by }] }
    }))
    const c = consultations.find((x) => x.id === id)
    if (c?.appointmentId) {
      if (status === 'Completed') updateAppointment(c.appointmentId, { status: 'Completed' })
      if (status === 'Cancelled') updateAppointment(c.appointmentId, { status: 'Cancelled' })
    }
  }, [consultations, updateAppointment])

  const saveConsultationForm = useCallback((id, form) => {
    setConsultations((list) => list.map((c) => (c.id === id ? { ...c, form } : c)))
  }, [])

  const saveDiagnosis = useCallback((id, diagnosis) => {
    setConsultations((list) => list.map((c) => (c.id === id ? { ...c, diagnosis } : c)))
  }, [])

  // ---- history (past consultations + any live consultation with a saved diagnosis) ----
  const history = useMemo(() => {
    const live = consultations
      .filter((c) => c.diagnosis?.primary)
      .map((c) => ({
        id: c.id, date: c.form.date?.split(' · ')[0] || TODAY_SHORT, patient: c.patient, patientId: c.patientId,
        complaint: c.form.chiefComplaint, reason: c.form.chiefComplaint,
        diagnosis: `${c.diagnosis.primary}${c.diagnosis.icd10 ? ` (${c.diagnosis.icd10})` : ''}`,
        treatment: c.diagnosis.treatment || '—', followUp: c.diagnosis.followUpDate || 'None required',
        prescription: c.prescription || 'None', doctor: c.doctor,
      }))
    return [...live, ...seedHistory]
  }, [consultations])

  // ---- notifications ----
  const makeNotifier = (setter) => ({
    markRead: (id) => setter((l) => l.map((n) => (n.id === id ? { ...n, read: true } : n))),
    markAllRead: () => setter((l) => l.map((n) => ({ ...n, read: true }))),
  })

  const value = {
    appointments, updateAppointment, deleteAppointment,
    consultations, getConsultation, startConsultation, createWalkIn, setConsultationStatus,
    saveConsultationForm, saveDiagnosis, emptyDiagnosis,
    history,
    doctorNotifications, doctorNotifier: makeNotifier(setDoctorNotifications),
    patientNotifications, patientNotifier: makeNotifier(setPatientNotifications),
  }
  return <ClinicContext.Provider value={value}>{children}</ClinicContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useClinic() {
  const ctx = useContext(ClinicContext)
  if (!ctx) throw new Error('useClinic must be used inside <ClinicProvider>')
  return ctx
}
