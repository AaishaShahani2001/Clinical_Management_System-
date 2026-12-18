export const ROLES = {
  CLINIC_ADMINISTRATOR: 'Clinic Administrator',
  PATIENT: 'Patient',
  RECEPTIONIST: 'Receptionist',
  DOCTOR: 'Doctor',
  BILLING_STAFF: 'Billing Staff',
}

export function hasRole(user, allowedRoles = []) {
  return allowedRoles.length === 0 || allowedRoles.includes(user?.role)
}
