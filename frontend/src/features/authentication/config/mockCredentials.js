import { ROLES } from '../../../utils/roles.js'

/**
 * Temporary development accounts for the shared sign-in page.
 * Admin stays in adminCredentials.js. Replace this file when
 * login is handled by the backend API.
 */
const mockCredentials = [
  {
    id: 'PAT-001',
    name: 'Amaya Fernando',
    email: 'patient@gmail.com',
    password: 'patient@1234',
    role: ROLES.PATIENT,
  },
  {
    id: 'P-1042',
    name: 'Kavindu Silva',
    email: 'kavindu.silva@example.com',
    password: 'Patient@12345',
    role: ROLES.PATIENT,
  },
  {
    id: 'REC-001',
    name: 'Nadeesha Perera',
    email: 'receptionist@fuchsius.com',
    password: 'Reception@12345',
    role: ROLES.RECEPTIONIST,
  },
  {
    id: 'DOC-001',
    name: 'Dr. Kamal Silva',
    email: 'doctor@gmail.com',
    password: 'doctor@1234',
    role: ROLES.DOCTOR,
    specialty: 'General Physician',
  },
  {
    id: 'DOC-002',
    name: 'Dr. Nimal Perera',
    email: 'dr.nimal@fuchsius.com',
    password: 'Doctor@12345',
    role: ROLES.DOCTOR,
    specialty: 'General Physician',
  },
  {
    id: 'BIL-001',
    name: 'Kavindi Jayawardena',
    email: 'billing@fuchsius.com',
    password: 'Billing@12345',
    role: ROLES.BILLING_STAFF,
  },
]

export default mockCredentials
