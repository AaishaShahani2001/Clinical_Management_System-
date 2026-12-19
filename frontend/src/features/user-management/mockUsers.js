import { ROLES } from '../../utils/roles.js'

export const USER_STATUSES = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  PENDING: 'pending',
}

export const userRoleOptions = [
  { value: ROLES.CLINIC_ADMINISTRATOR, label: ROLES.CLINIC_ADMINISTRATOR },
  { value: ROLES.DOCTOR, label: ROLES.DOCTOR },
  { value: ROLES.RECEPTIONIST, label: ROLES.RECEPTIONIST },
  { value: ROLES.BILLING_STAFF, label: ROLES.BILLING_STAFF },
  { value: ROLES.PATIENT, label: ROLES.PATIENT },
]

export function roleOptionsFromDirectory(roles = [], currentRole = '') {
  return roles
    .filter((role) => role.status === 'active' || role.name === currentRole)
    .map((role) => ({ value: role.name, label: role.name }))
}

export const userStatusOptions = [
  { value: USER_STATUSES.ACTIVE, label: 'Active' },
  { value: USER_STATUSES.INACTIVE, label: 'Inactive' },
  { value: USER_STATUSES.PENDING, label: 'Pending' },
]

export const departmentOptions = [
  'Clinic Administration',
  'Cardiology',
  'Front Desk',
  'Neurology',
  'Outpatient',
  'Patient Records',
  'Billing',
].map((value) => ({ value, label: value }))

export function splitUserName(name = '') {
  const parts = name.replace(/^Dr\.\s+/i, '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return { firstName: '', lastName: '' }
  if (parts.length === 1) return { firstName: parts[0], lastName: '' }
  return { firstName: parts[0], lastName: parts.slice(1).join(' ') }
}

export function joinUserName(firstName, lastName) {
  return [firstName.trim(), lastName.trim()].filter(Boolean).join(' ')
}

export const initialUsers = [
  {
    id: 'USR-1001',
    name: 'Dr. Sarah Jenkins',
    email: 's.jenkins@fuchsius.com',
    phone: '+94 77 120 1001',
    role: ROLES.CLINIC_ADMINISTRATOR,
    status: USER_STATUSES.ACTIVE,
    department: 'Clinic Administration',
    designation: 'Clinic Administrator',
    licenseId: 'EMP-2022-014',
    lastLogin: 'Today, 08:30 AM',
    createdAt: '2022-01-14',
  },
  {
    id: 'USR-1002',
    name: 'Dr. Kasun Perera',
    email: 'k.perera@fuchsius.com',
    phone: '+94 71 890 1234',
    role: ROLES.DOCTOR,
    status: USER_STATUSES.ACTIVE,
    department: 'Cardiology',
    designation: 'Senior Consultant Cardiologist',
    licenseId: 'EMP-2022-042',
    lastLogin: 'Today, 09:15 AM',
    createdAt: '2022-03-02',
  },
  {
    id: 'USR-1003',
    name: 'Dilani Alwis',
    email: 'd.alwis@fuchsius.com',
    phone: '+94 76 345 6789',
    role: ROLES.RECEPTIONIST,
    status: USER_STATUSES.ACTIVE,
    department: 'Front Desk',
    designation: 'Front Desk Officer',
    licenseId: 'EMP-2023-018',
    lastLogin: 'Today, 07:45 AM',
    createdAt: '2023-06-18',
  },
  {
    id: 'USR-1004',
    name: 'Marcus Vance',
    email: 'm.vance@fuchsius.com',
    phone: '+94 70 456 7890',
    role: ROLES.PATIENT,
    status: USER_STATUSES.ACTIVE,
    department: 'Outpatient',
    designation: 'Registered Patient',
    licenseId: 'EMP-2023-109',
    lastLogin: 'Yesterday, 05:20 PM',
    createdAt: '2023-11-09',
  },
  {
    id: 'USR-1005',
    name: 'Dr. Elena Rostova',
    email: 'e.rostova@fuchsius.com',
    phone: '+94 77 901 2345',
    role: ROLES.DOCTOR,
    status: USER_STATUSES.PENDING,
    department: 'Neurology',
    designation: 'Consultant Neurologist',
    licenseId: 'EMP-2024-021',
    lastLogin: 'Yesterday, 03:10 PM',
    createdAt: '2024-08-21',
  },
  {
    id: 'USR-1006',
    name: 'Chaminda Bandara',
    email: 'c.bandara@fuchsius.com',
    phone: '+94 72 456 7890',
    role: ROLES.RECEPTIONIST,
    status: USER_STATUSES.INACTIVE,
    department: 'Front Desk',
    designation: 'Reception Coordinator',
    licenseId: 'EMP-2024-011',
    lastLogin: 'Oct 26, 2024',
    createdAt: '2024-02-11',
  },
  {
    id: 'USR-1007',
    name: 'Amaya Fernando',
    email: 'a.fernando@fuchsius.com',
    phone: '+94 75 234 5678',
    role: ROLES.PATIENT,
    status: USER_STATUSES.PENDING,
    department: 'Patient Records',
    designation: 'Patient',
    licenseId: 'EMP-2024-102',
    lastLogin: 'Oct 20, 2024',
    createdAt: '2024-10-02',
  },
  {
    id: 'USR-1008',
    name: 'Sanduni Fernando',
    email: 's.fernando@fuchsius.com',
    phone: '+94 71 567 8901',
    role: ROLES.PATIENT,
    status: USER_STATUSES.INACTIVE,
    department: 'Patient Records',
    designation: 'Patient',
    licenseId: 'EMP-2024-116',
    lastLogin: 'Oct 18, 2024',
    createdAt: '2024-05-16',
  },
  {
    id: 'USR-1009',
    name: 'Kavindi Jayawardena',
    email: 'billing@fuchsius.com',
    phone: '+94 77 654 3210',
    role: ROLES.BILLING_STAFF,
    status: USER_STATUSES.ACTIVE,
    department: 'Billing',
    designation: 'Billing Officer',
    licenseId: 'EMP-2024-088',
    lastLogin: 'Today, 08:05 AM',
    createdAt: '2024-04-08',
  },
]

export function formatUserDate(value) {
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function userInitials(name) {
  return name
    .split(' ')
    .filter((part) => part && part.toLowerCase() !== 'dr.')
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}
