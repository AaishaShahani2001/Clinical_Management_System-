import api from './api.js'
import {
  PATIENT_STATUSES,
  formatPatientDate,
  mockPatients,
  patientAge,
  patientInitials,
  withProfile,
} from '../pages/admin/PatientManagement/data/mockPatients.js'

const PATIENT_PROFILE_OVERRIDES_KEY = 'cms-patient-profile-overrides-v1'

const portalSeedPatients = [
  {
    id: 'PAT-001',
    name: 'Amaya Fernando',
    email: 'patient@gmail.com',
    phone: '+94 75 234 5678',
    alternatePhone: '+94 11 258 4412',
    gender: 'Female',
    dateOfBirth: '1994-06-15',
    nationalId: '199416702819',
    maritalStatus: 'Single',
    bloodGroup: 'O+',
    address: '18 Barnes Place, Colombo 07',
    city: 'Colombo 07',
    postalCode: '00700',
    emergencyName: 'Roshan Fernando',
    emergencyPhone: '+94 77 812 3309',
    emergencyRelationship: 'Father',
    contactPreference: 'SMS & Email',
    consent: 'Confirmed',
    coverage: 'Insured',
    status: PATIENT_STATUSES.ACTIVE,
    registeredAt: '2025-02-10',
    allergies: [{ name: 'Penicillin', level: 'Moderate' }, { name: 'Dust', level: 'Mild' }],
    conditions: ['Essential Hypertension', 'Mild Seasonal Rhinitis'],
  },
  {
    id: 'P-1042',
    name: 'Kavindu Silva',
    email: 'kavindu.silva@example.com',
    phone: '+94 77 123 4567',
    alternatePhone: '+94 81 224 9011',
    gender: 'Male',
    dateOfBirth: '1992-03-12',
    nationalId: '921234567V',
    maritalStatus: 'Married',
    bloodGroup: 'O+',
    address: '24 Temple Road, Kandy',
    city: 'Kandy',
    postalCode: '20000',
    emergencyName: 'Sunil Silva',
    emergencyPhone: '+94 71 555 0102',
    emergencyRelationship: 'Father',
    contactPreference: 'SMS & Email',
    consent: 'Confirmed',
    coverage: 'Insured',
    status: PATIENT_STATUSES.ACTIVE,
    registeredAt: '2024-05-18',
    allergies: [{ name: 'Penicillin', level: 'High' }, { name: 'Dust', level: 'Mild' }],
    conditions: ['Hypertension'],
  },
]

function readProfileOverrides() {
  try {
    const raw = localStorage.getItem(PATIENT_PROFILE_OVERRIDES_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function writeProfileOverrides(overrides) {
  try {
    localStorage.setItem(PATIENT_PROFILE_OVERRIDES_KEY, JSON.stringify(overrides))
  } catch {
    // Ignore storage quota issues in restricted environments
  }
}

function buildDirectoryPatients() {
  const overrides = readProfileOverrides()
  const combined = [
    ...portalSeedPatients,
    ...mockPatients.map((patient) => withProfile(patient)),
  ]
  const byId = new Map()
  for (const patient of combined) {
    const override = overrides[patient.id] || {}
    byId.set(patient.id, {
      maritalStatus: 'Single',
      ...withProfile(patient),
      ...override,
    })
  }
  return Array.from(byId.values())
}

function shouldFallback(error) {
  return !error?.response || error.response.status === 404 || error.response.status >= 500
}

/**
 * Fetches all patients via Aisha's Patient Management API (/patients),
 * falling back to Aisha's mockPatients directory + portal seed accounts offline.
 */
export async function fetchPatients() {
  try {
    const response = await api.get('/patients')
    const data = response?.data?.data ?? response?.data
    if (Array.isArray(data)) {
      return data.map((patient) => withProfile(patient))
    }
  } catch (error) {
    if (!shouldFallback(error)) throw error
  }
  return buildDirectoryPatients()
}

/**
 * Fetches a single patient profile by ID via Aisha's Patient Management API (/patients/:id).
 * Enforces self-only access if requester is a Patient.
 */
export async function fetchPatientProfile(patientId, requester = null) {
  if (requester?.role === 'Patient' && requester.id !== patientId) {
    const forbidden = new Error('Access denied: patients can only view their own profile.')
    forbidden.status = 403
    throw forbidden
  }

  try {
    const response = await api.get(`/patients/${encodeURIComponent(patientId)}`)
    const data = response?.data?.data ?? response?.data
    if (data && data.id) {
      return { maritalStatus: 'Single', ...withProfile(data) }
    }
  } catch (error) {
    if (!shouldFallback(error)) throw error
  }

  const directory = buildDirectoryPatients()
  const found =
    directory.find((item) => item.id === patientId) ??
    (requester?.email
      ? directory.find((item) => item.email?.toLowerCase() === requester.email.toLowerCase())
      : null)

  if (found) return found

  if (requester && requester.id === patientId) {
    return {
      maritalStatus: 'Single',
      ...withProfile({
        id: requester.id,
        name: requester.name || 'Patient',
        email: requester.email || '',
        phone: '',
        gender: 'Not specified',
        dateOfBirth: '',
        bloodGroup: '—',
        address: '',
        emergencyName: '',
        emergencyPhone: '',
        emergencyRelationship: '',
        status: PATIENT_STATUSES.ACTIVE,
        registeredAt: new Date().toISOString().slice(0, 10),
      }),
    }
  }

  return null
}

/**
 * Updates contact/profile fields via Aisha's Patient Management API (PATCH /patients/:id).
 * Enforces self-only updates for Patient role.
 */
export async function updatePatientProfile(patientId, changes, requester = null) {
  if (requester?.role === 'Patient' && requester.id !== patientId) {
    const forbidden = new Error('Access denied: patients can only update their own profile.')
    forbidden.status = 403
    throw forbidden
  }

  try {
    const response = await api.patch(`/patients/${encodeURIComponent(patientId)}`, changes)
    const data = response?.data?.data ?? response?.data
    if (data && data.id) {
      return { maritalStatus: 'Single', ...withProfile(data) }
    }
  } catch (error) {
    if (!shouldFallback(error)) throw error
  }

  const overrides = readProfileOverrides()
  overrides[patientId] = {
    ...(overrides[patientId] || {}),
    ...changes,
  }
  writeProfileOverrides(overrides)
  return fetchPatientProfile(patientId, requester)
}

export { formatPatientDate, patientAge, patientInitials }
