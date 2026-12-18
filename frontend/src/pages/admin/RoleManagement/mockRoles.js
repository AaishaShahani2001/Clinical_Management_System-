import { ROLES } from '../../../utils/roles.js'

export const ROLE_STATUSES = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
}

function module(section, sectionLabel, key, label) {
  return {
    section,
    sectionLabel,
    key,
    label,
    actions: ['view', 'create', 'edit', 'delete'],
  }
}

export const permissionGroups = [
  module('admin', 'Admin portal', 'admin.dashboard', 'Dashboard'),
  module('admin', 'Admin portal', 'admin.patients', 'Patient Management'),
  module('admin', 'Admin portal', 'admin.appointments', 'Appointments'),
  module('admin', 'Admin portal', 'admin.doctors', 'Doctor & Staff'),
  module('admin', 'Admin portal', 'admin.records', 'Medical Records'),
  module('admin', 'Admin portal', 'admin.prescriptions', 'Prescriptions'),
  module('admin', 'Admin portal', 'admin.billing', 'Billing & Invoices'),
  module('admin', 'Admin portal', 'admin.audit', 'Audit Logs'),
  module('reception', 'Reception portal — Front desk', 'reception.desk', 'Front Desk'),
  module('reception', 'Reception portal — Front desk', 'reception.patients', 'Patients'),
  module('reception', 'Reception portal — Front desk', 'reception.appointments', 'Appointments'),
  module('reception', 'Reception portal — Front desk', 'reception.schedules', 'Doctor Schedules'),
  module('doctor', 'Doctor portal — Doctors', 'doctor.dashboard', 'Dashboard'),
  module('doctor', 'Doctor portal — Doctors', 'doctor.appointments', 'My Appointments'),
  module('doctor', 'Doctor portal — Doctors', 'doctor.consultations', 'Consultations'),
  module('doctor', 'Doctor portal — Doctors', 'doctor.history', 'Consultation History'),
  module('doctor', 'Doctor portal — Doctors', 'doctor.records', 'Medical Records'),
  module('doctor', 'Doctor portal — Doctors', 'doctor.prescriptions', 'Prescriptions'),
  module('doctor', 'Doctor portal — Doctors', 'doctor.rx', 'Rx History'),
  module('patient', 'Patient portal — Registered patient', 'patient.dashboard', 'Dashboard'),
  module('patient', 'Patient portal — Registered patient', 'patient.profile', 'My Profile'),
  module('patient', 'Patient portal — Registered patient', 'patient.record', 'Medical Record'),
  module('patient', 'Patient portal — Registered patient', 'patient.consultations', 'Consultations'),
  module('patient', 'Patient portal — Registered patient', 'patient.prescriptions', 'Prescriptions'),
  module('billing', 'Billing portal — Billing staff', 'billing.overview', 'Overview'),
  module('billing', 'Billing portal — Billing staff', 'billing.history', 'Billing History'),
  module('billing', 'Billing portal — Billing staff', 'billing.payments', 'Payments'),
  module('billing', 'Billing portal — Billing staff', 'billing.counter', 'Billing Counter'),
  module('billing', 'Billing portal — Billing staff', 'billing.invoices', 'Invoices'),
]

export const permissionActions = ['view', 'create', 'edit', 'delete']

function grant(selections) {
  return Object.fromEntries(permissionGroups.map((group) => [
    group.key,
    (selections[group.key] || []).filter((action) => group.actions.includes(action)),
  ]))
}

function grantAll() {
  return Object.fromEntries(permissionGroups.map((group) => [group.key, [...group.actions]]))
}

export function countPermissions(permissions = {}) {
  return Object.values(permissions).reduce((total, actions) => total + actions.length, 0)
}

export function totalPermissionSlots() {
  return permissionGroups.reduce((total, group) => total + group.actions.length, 0)
}

export const initialRoles = [
  {
    id: 'ROL-001',
    key: 'admin',
    name: ROLES.CLINIC_ADMINISTRATOR,
    description: 'Unrestricted clinic administration across users, roles, records, and settings.',
    system: true,
    protected: true,
    status: ROLE_STATUSES.ACTIVE,
    assignedUsers: 1,
    createdAt: '2022-01-14',
    permissions: grantAll(),
  },
  {
    id: 'ROL-002',
    key: 'doctor',
    name: ROLES.DOCTOR,
    description: 'Clinical consultations, medical records, and the doctor appointment schedule.',
    system: true,
    protected: false,
    status: ROLE_STATUSES.ACTIVE,
    assignedUsers: 2,
    createdAt: '2022-03-02',
    permissions: grant({
      'admin.patients': ['view'],
      'admin.records': ['view', 'edit'],
      'doctor.dashboard': ['view'],
      'doctor.appointments': ['view', 'create', 'edit'],
      'doctor.consultations': ['view', 'create', 'edit'],
      'doctor.history': ['view'],
      'doctor.records': ['view', 'create', 'edit'],
      'doctor.prescriptions': ['view', 'create', 'edit'],
      'doctor.rx': ['view'],
    }),
  },
  {
    id: 'ROL-003',
    key: 'receptionist',
    name: ROLES.RECEPTIONIST,
    description: 'Patient registration, appointment booking, and front-desk billing.',
    system: true,
    protected: false,
    status: ROLE_STATUSES.ACTIVE,
    assignedUsers: 2,
    createdAt: '2023-06-18',
    permissions: grant({
      'admin.dashboard': ['view'],
      'admin.patients': ['view', 'create', 'edit'],
      'admin.appointments': ['view', 'create', 'edit'],
      'admin.billing': ['view', 'create'],
      'reception.desk': ['view'],
      'reception.patients': ['view', 'create', 'edit'],
      'reception.appointments': ['view', 'create', 'edit'],
      'reception.schedules': ['view'],
    }),
  },
  {
    id: 'ROL-004',
    key: 'patient',
    name: ROLES.PATIENT,
    description: 'Personal appointments, shared records, and patient notifications.',
    system: true,
    protected: false,
    status: ROLE_STATUSES.ACTIVE,
    assignedUsers: 3,
    createdAt: '2023-11-09',
    permissions: grant({
      'patient.dashboard': ['view'],
      'patient.profile': ['view', 'edit'],
      'patient.record': ['view'],
      'patient.consultations': ['view'],
      'patient.prescriptions': ['view'],
    }),
  },
  {
    id: 'ROL-005',
    key: 'client',
    name: 'Client',
    description: 'Organization billing summaries, reports, and client notifications.',
    system: true,
    protected: false,
    status: ROLE_STATUSES.ACTIVE,
    assignedUsers: 1,
    createdAt: '2024-02-11',
    permissions: grant({
      'admin.dashboard': ['view'],
      'admin.billing': ['view'],
      'patient.profile': ['view'],
    }),
  },
  {
    id: 'ROL-006',
    key: 'billing',
    name: ROLES.BILLING_STAFF,
    description: 'Invoices, payments, billing history, and the billing counter.',
    system: true,
    protected: false,
    status: ROLE_STATUSES.ACTIVE,
    assignedUsers: 1,
    createdAt: '2024-04-08',
    permissions: grant({
      'admin.billing': ['view', 'create', 'edit'],
      'billing.overview': ['view'],
      'billing.history': ['view'],
      'billing.payments': ['view', 'create'],
      'billing.counter': ['view', 'create', 'edit'],
      'billing.invoices': ['view', 'create', 'edit'],
    }),
  },
]

export function formatRoleDate(value) {
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}
