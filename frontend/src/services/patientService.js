import api from './api.js'
import {
  PATIENT_STATUSES,
  formatPatientDate,
  patientAge,
  patientInitials,
} from '../pages/admin/PatientManagement/data/mockPatients.js'

function readError(error, fallback) {
  return error?.response?.data?.message || fallback
}

function readErrors(error) {
  return error?.response?.data?.errors || []
}

export function toListPatient(patient) {
  return {
    ...patient,
    id: patient.id || patient.patientCode,
    status: patient.status || PATIENT_STATUSES.ACTIVE,
  }
}

export async function fetchPatientPage(params = {}) {
  const response = await api.get('/patients', { params })
  const data = response.data?.data || {}
  return {
    records: (data.records || []).map(toListPatient),
    pagination: data.pagination || { page: 1, limit: 6, total: 0, totalPages: 1 },
    summary: data.summary || { total: 0, active: 0, inactive: 0, newThisMonth: 0 },
  }
}

export async function fetchPatients(params = {}) {
  const page = await fetchPatientPage({ limit: 100, ...params })
  return page.records
}

export async function fetchPatientProfile(patientId, requester = null) {
  if (requester?.role === 'Patient' && requester.id !== patientId && requester.patientCode && requester.patientCode !== patientId) {
    const forbidden = new Error('Access denied: patients can only view their own profile.')
    forbidden.status = 403
    throw forbidden
  }

  const response = await api.get(`/patients/${encodeURIComponent(patientId)}`)
  const patient = response.data?.data?.patient
  if (!patient) return null
  return toListPatient(patient)
}

export async function registerPatient(payload) {
  try {
    const response = await api.post('/patients', payload)
    return {
      ok: true,
      patient: toListPatient(response.data?.data?.patient),
      message: response.data?.message || 'Patient registered.',
    }
  } catch (error) {
    return {
      ok: false,
      message: readError(error, 'Unable to register the patient.'),
      errors: readErrors(error),
    }
  }
}

export async function updatePatient(patientId, payload) {
  try {
    const response = await api.put(`/patients/${encodeURIComponent(patientId)}`, payload)
    return {
      ok: true,
      patient: toListPatient(response.data?.data?.patient),
      message: response.data?.message || 'Patient updated.',
    }
  } catch (error) {
    return {
      ok: false,
      message: readError(error, 'Unable to update the patient.'),
      errors: readErrors(error),
    }
  }
}

export async function updatePatientStatus(patientId, status) {
  const response = await api.patch(`/patients/${encodeURIComponent(patientId)}/status`, { status })
  return toListPatient(response.data?.data?.patient)
}

export async function updatePatientProfile(patientId, changes, requester = null) {
  if (requester?.role === 'Patient' && requester.id !== patientId) {
    const forbidden = new Error('Access denied: patients can only update their own profile.')
    forbidden.status = 403
    throw forbidden
  }

  const current = await fetchPatientProfile(patientId, requester)
  if (!current?.intake) {
    throw new Error('Patient record not found.')
  }

  const payload = {
    ...current.intake,
    primaryPhone: changes.phone || current.intake.primaryPhone,
    email: changes.email || current.intake.email,
    address: changes.address || current.intake.address,
    proxyName: changes.emergencyName || current.intake.proxyName,
    emergencyPhone: changes.emergencyPhone || current.intake.emergencyPhone,
    confirmIntake: true,
    proxyAuthorized: true,
  }

  const result = await updatePatient(current.id, payload)
  if (!result.ok) {
    throw new Error(result.message)
  }
  return result.patient
}

export { formatPatientDate, patientAge, patientInitials }
