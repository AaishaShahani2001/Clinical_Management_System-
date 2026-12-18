import api from './api.js'
import {
  initialAppointments,
  initialConsultations,
  initialMedicalRecords,
  initialPrescriptions,
} from '../features/clinical/mockClinicalData.js'

const CLINICAL_STORE_KEY = 'cms-clinical-store-v1'

function cloneData(value) {
  return JSON.parse(JSON.stringify(value))
}

function defaultStore() {
  return {
    appointments: cloneData(initialAppointments),
    consultations: cloneData(initialConsultations),
    medicalRecords: cloneData(initialMedicalRecords),
    prescriptions: cloneData(initialPrescriptions),
  }
}

export function readClinicalStore() {
  try {
    const raw = localStorage.getItem(CLINICAL_STORE_KEY)
    if (!raw) {
      const seed = defaultStore()
      localStorage.setItem(CLINICAL_STORE_KEY, JSON.stringify(seed))
      return seed
    }
    const parsed = JSON.parse(raw)
    return {
      appointments: Array.isArray(parsed.appointments) ? parsed.appointments : cloneData(initialAppointments),
      consultations: Array.isArray(parsed.consultations) ? parsed.consultations : cloneData(initialConsultations),
      medicalRecords: parsed.medicalRecords && typeof parsed.medicalRecords === 'object' ? parsed.medicalRecords : cloneData(initialMedicalRecords),
      prescriptions: Array.isArray(parsed.prescriptions) ? parsed.prescriptions : cloneData(initialPrescriptions),
    }
  } catch {
    return defaultStore()
  }
}

export function writeClinicalStore(store) {
  try {
    localStorage.setItem(CLINICAL_STORE_KEY, JSON.stringify(store))
  } catch {
    // Ignore storage write errors in restricted environments
  }
}

function shouldFallback(error) {
  return !error?.response || error.response.status === 404 || error.response.status >= 500
}

function formatNowShort() {
  const now = new Date()
  const day = String(now.getDate()).padStart(2, '0')
  const month = now.toLocaleDateString('en-US', { month: 'short' })
  const hours = String(now.getHours()).padStart(2, '0')
  const minutes = String(now.getMinutes()).padStart(2, '0')
  return `${day} ${month} · ${hours}:${minutes}`
}

function nextSequentialId(items, prefix, base) {
  const max = items.reduce((highest, item) => {
    const num = Number(String(item.id).replace(/\D/g, ''))
    return Number.isFinite(num) ? Math.max(highest, num) : highest
  }, base)
  return `${prefix}-${max + 1}`
}

export function assertPatientScope(requester, targetPatientId) {
  if (requester?.role === 'Patient' && targetPatientId && requester.id !== targetPatientId) {
    const error = new Error('Access denied: patients may only access their own clinical records.')
    error.status = 403
    throw error
  }
}

// ---------------- Appointments ----------------

export async function getDoctorAppointments(doctorId) {
  try {
    const response = await api.get('/appointments', { params: { doctorId } })
    const list = response?.data?.data ?? response?.data
    if (Array.isArray(list)) return list
  } catch (error) {
    if (!shouldFallback(error)) throw error
  }
  const store = readClinicalStore()
  return store.appointments
}

export async function getPatientAppointments(patientId, requester) {
  assertPatientScope(requester, patientId)
  try {
    const response = await api.get(`/patients/${encodeURIComponent(patientId)}/appointments`)
    const list = response?.data?.data ?? response?.data
    if (Array.isArray(list)) return list
  } catch (error) {
    if (!shouldFallback(error)) throw error
  }
  const store = readClinicalStore()
  return store.appointments.filter((item) => item.patientId === patientId)
}

export async function updateAppointment(appointmentId, changes) {
  try {
    const response = await api.patch(`/appointments/${encodeURIComponent(appointmentId)}`, changes)
    const updated = response?.data?.data ?? response?.data
    if (updated?.id) return updated
  } catch (error) {
    if (!shouldFallback(error)) throw error
  }
  const store = readClinicalStore()
  store.appointments = store.appointments.map((item) =>
    item.id === appointmentId ? { ...item, ...changes } : item,
  )
  writeClinicalStore(store)
  return store.appointments.find((item) => item.id === appointmentId) ?? null
}

export async function bookPatientAppointment(payload, requester) {
  assertPatientScope(requester, payload.patientId)
  try {
    const response = await api.post('/appointments', payload)
    const created = response?.data?.data ?? response?.data
    if (created?.id) return created
  } catch (error) {
    if (!shouldFallback(error)) throw error
  }
  const store = readClinicalStore()
  const record = {
    id: nextSequentialId(store.appointments, 'AP', 509),
    patientId: payload.patientId,
    patientName: payload.patientName,
    doctorId: payload.doctorId || 'DOC-001',
    doctorName: payload.doctorName || 'Dr. Kamal Silva',
    date: payload.date,
    time: payload.time || '09:30',
    type: payload.type || 'Follow-up',
    reason: payload.reason || 'General consultation',
    status: 'Scheduled',
    notes: payload.notes || '',
    consultationId: null,
  }
  store.appointments = [record, ...store.appointments]
  writeClinicalStore(store)
  return record
}

// ---------------- Consultations ----------------

export async function getConsultations(filters = {}) {
  try {
    const response = await api.get('/consultations', { params: filters })
    const list = response?.data?.data ?? response?.data
    if (Array.isArray(list)) return list
  } catch (error) {
    if (!shouldFallback(error)) throw error
  }
  const store = readClinicalStore()
  return store.consultations
}

export async function getPatientConsultations(patientId, requester) {
  assertPatientScope(requester, patientId)
  try {
    const response = await api.get(`/patients/${encodeURIComponent(patientId)}/consultations`)
    const list = response?.data?.data ?? response?.data
    if (Array.isArray(list)) return list
  } catch (error) {
    if (!shouldFallback(error)) throw error
  }
  const store = readClinicalStore()
  return store.consultations.filter((item) => item.patientId === patientId)
}

export async function saveConsultation(draft, actorName = 'Dr. K. Silva') {
  const isUpdate = Boolean(draft.id)
  try {
    const response = isUpdate
      ? await api.put(`/consultations/${encodeURIComponent(draft.id)}`, draft)
      : await api.post('/consultations', draft)
    const saved = response?.data?.data ?? response?.data
    if (saved?.id) return saved
  } catch (error) {
    if (!shouldFallback(error)) throw error
  }

  const store = readClinicalStore()
  if (isUpdate) {
    store.consultations = store.consultations.map((item) => {
      if (item.id !== draft.id) return item
      const statusChanged = draft.status && draft.status !== item.status
      const nextHistory = statusChanged
        ? [...(item.statusHistory || []), { status: draft.status, timestamp: formatNowShort(), actor: actorName }]
        : item.statusHistory
      return {
        ...item,
        ...draft,
        statusHistory: nextHistory,
      }
    })
    if (draft.appointmentId && draft.status === 'Completed') {
      store.appointments = store.appointments.map((apt) =>
        apt.id === draft.appointmentId ? { ...apt, status: 'Completed', consultationId: draft.id } : apt,
      )
    }
    writeClinicalStore(store)
    return store.consultations.find((item) => item.id === draft.id)
  }

  const id = nextSequentialId(store.consultations, 'CN', 3314)
  const now = new Date()
  const record = {
    ...draft,
    id,
    date: draft.date || now.toISOString().slice(0, 10),
    startedAt: draft.startedAt || `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
    status: draft.status || 'In progress',
    statusHistory: [
      { status: 'Scheduled', timestamp: formatNowShort(), actor: 'Front desk' },
      { status: draft.status || 'In progress', timestamp: formatNowShort(), actor: actorName },
    ],
  }
  store.consultations = [record, ...store.consultations]
  if (record.appointmentId) {
    store.appointments = store.appointments.map((apt) =>
      apt.id === record.appointmentId
        ? {
            ...apt,
            consultationId: record.id,
            status: record.status === 'Completed' ? 'Completed' : apt.status === 'Scheduled' ? 'Checked in' : apt.status,
          }
        : apt,
    )
  }
  writeClinicalStore(store)
  return record
}

export async function updateConsultationStatus(consultationId, nextStatus, actorName = 'Dr. K. Silva') {
  try {
    const response = await api.patch(`/consultations/${encodeURIComponent(consultationId)}/status`, {
      status: nextStatus,
    })
    const updated = response?.data?.data ?? response?.data
    if (updated?.id) return updated
  } catch (error) {
    if (!shouldFallback(error)) throw error
  }

  const store = readClinicalStore()
  let linkedAppointmentId = null
  store.consultations = store.consultations.map((item) => {
    if (item.id !== consultationId) return item
    linkedAppointmentId = item.appointmentId
    return {
      ...item,
      status: nextStatus,
      statusHistory: [
        ...(item.statusHistory || []),
        { status: nextStatus, timestamp: formatNowShort(), actor: actorName },
      ],
    }
  })

  if (linkedAppointmentId && (nextStatus === 'Completed' || nextStatus === 'Cancelled')) {
    store.appointments = store.appointments.map((apt) =>
      apt.id === linkedAppointmentId ? { ...apt, status: nextStatus } : apt,
    )
  }

  writeClinicalStore(store)
  return store.consultations.find((item) => item.id === consultationId) ?? null
}

// ---------------- Medical Records ----------------

export async function getMedicalRecord(patientId, requester) {
  assertPatientScope(requester, patientId)
  try {
    const response = await api.get(`/patients/${encodeURIComponent(patientId)}/medical-record`)
    const record = response?.data?.data ?? response?.data
    if (record?.patientId) return record
  } catch (error) {
    if (!shouldFallback(error)) throw error
  }

  const store = readClinicalStore()
  return (
    store.medicalRecords[patientId] ?? {
      patientId,
      lastUpdated: new Date().toISOString().slice(0, 10),
      vitals: {
        bloodPressure: '120/80 mmHg',
        heartRate: '72 bpm',
        weight: '—',
        height: '—',
        bmi: '—',
      },
      bpTrend: [
        { month: 'Jul', systolic: 122 },
        { month: 'Aug', systolic: 120 },
        { month: 'Sep', systolic: 121 },
        { month: 'Oct', systolic: 119 },
        { month: 'Nov', systolic: 120 },
        { month: 'Dec', systolic: 120 },
      ],
      healthSummary: {
        medicationAdherence: 90,
        followUpsAttended: 100,
        bpGoalProgress: 85,
        bpGoalLabel: 'Goal: BP below 130',
      },
      allergies: [],
      conditions: [],
      currentMedications: [],
      labResults: [],
      history: [],
    }
  )
}

export async function updateMedicalRecord(patientId, updater) {
  try {
    const response = await api.put(`/patients/${encodeURIComponent(patientId)}/medical-record`, updater)
    const saved = response?.data?.data ?? response?.data
    if (saved?.patientId) return saved
  } catch (error) {
    if (!shouldFallback(error)) throw error
  }

  const store = readClinicalStore()
  const existing = await getMedicalRecord(patientId)
  const next = {
    ...existing,
    ...updater,
    patientId,
    lastUpdated: new Date().toISOString().slice(0, 10),
  }
  store.medicalRecords[patientId] = next
  writeClinicalStore(store)
  return next
}

// ---------------- Prescriptions ----------------

export async function getPrescriptions(filters = {}) {
  try {
    const response = await api.get('/prescriptions', { params: filters })
    const list = response?.data?.data ?? response?.data
    if (Array.isArray(list)) return list
  } catch (error) {
    if (!shouldFallback(error)) throw error
  }
  const store = readClinicalStore()
  return store.prescriptions
}

export async function getPatientPrescriptions(patientId, requester) {
  assertPatientScope(requester, patientId)
  try {
    const response = await api.get(`/patients/${encodeURIComponent(patientId)}/prescriptions`)
    const list = response?.data?.data ?? response?.data
    if (Array.isArray(list)) {
      return list.filter((rx) => rx.status !== 'Draft')
    }
  } catch (error) {
    if (!shouldFallback(error)) throw error
  }
  const store = readClinicalStore()
  return store.prescriptions.filter((rx) => rx.patientId === patientId && rx.status !== 'Draft')
}

export async function savePrescription(draft) {
  const isUpdate = Boolean(draft.id)
  try {
    const response = isUpdate
      ? await api.put(`/prescriptions/${encodeURIComponent(draft.id)}`, draft)
      : await api.post('/prescriptions', draft)
    const saved = response?.data?.data ?? response?.data
    if (saved?.id) return saved
  } catch (error) {
    if (!shouldFallback(error)) throw error
  }

  const store = readClinicalStore()
  if (isUpdate && store.prescriptions.some((item) => item.id === draft.id)) {
    store.prescriptions = store.prescriptions.map((item) =>
      item.id === draft.id ? { ...item, ...draft } : item,
    )
    if (draft.consultationId) {
      store.consultations = store.consultations.map((c) =>
        c.id === draft.consultationId ? { ...c, prescriptionId: draft.id } : c,
      )
    }
    writeClinicalStore(store)
    return store.prescriptions.find((item) => item.id === draft.id)
  }

  const id = nextSequentialId(store.prescriptions, 'RX', 2042)
  const record = {
    ...draft,
    id,
    date: draft.date || new Date().toISOString().slice(0, 10),
    status: draft.status || 'Draft',
  }
  store.prescriptions = [record, ...store.prescriptions]
  if (record.consultationId) {
    store.consultations = store.consultations.map((c) =>
      c.id === record.consultationId ? { ...c, prescriptionId: record.id } : c,
    )
  }
  writeClinicalStore(store)
  return record
}

export async function deletePrescription(prescriptionId) {
  try {
    await api.delete(`/prescriptions/${encodeURIComponent(prescriptionId)}`)
  } catch (error) {
    if (!shouldFallback(error)) throw error
  }

  const store = readClinicalStore()
  store.prescriptions = store.prescriptions.filter((item) => item.id !== prescriptionId)
  writeClinicalStore(store)
}
