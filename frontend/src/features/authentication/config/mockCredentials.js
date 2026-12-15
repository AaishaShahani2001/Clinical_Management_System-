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
    email: 'patient@fuchsius.com',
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
    email: 'doctor@fuchsius.com',
    password: 'Doctor@12345',
    role: ROLES.DOCTOR,
  },
]

export default mockCredentials
