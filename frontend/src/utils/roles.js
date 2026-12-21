export const ROLES = {
  VISITOR: 'Visitor',
  CLINIC_ADMINISTRATOR: 'Clinic Administrator',
  PATIENT: 'Patient',
  RECEPTIONIST: 'Receptionist',
  DOCTOR: 'Doctor',
  BILLING_STAFF: 'Billing Staff',
}

export const ROLE_HOME = {
  [ROLES.CLINIC_ADMINISTRATOR]: '/admin',
  [ROLES.DOCTOR]: '/doctor',
  [ROLES.PATIENT]: '/patient',
  [ROLES.RECEPTIONIST]: '/receptionist',
  [ROLES.BILLING_STAFF]: '/billing-staff/billing',
}

export function hasRole(user, allowedRoles = []) {
  return allowedRoles.length === 0 || allowedRoles.includes(user?.role)
}

export function homePathForRole(role) {
  return ROLE_HOME[role] || null
}
