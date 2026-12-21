/**
 * Role names used by the Clinical Management System frontend.
 * Admin-controlled role assignment will use these values later.
 * VISITOR is the default role for public signup.
 */
export const ROLES = {
  VISITOR: 'Visitor',
  CLINIC_ADMINISTRATOR: 'Clinic Administrator',
  PATIENT: 'Patient',
  RECEPTIONIST: 'Receptionist',
  DOCTOR: 'Doctor',
  BILLING_STAFF: 'Billing Staff',
}

export const ROLE_KEYS = {
  VISITOR: 'visitor',
  ADMIN: 'admin',
  DOCTOR: 'doctor',
  RECEPTIONIST: 'receptionist',
  PATIENT: 'patient',
  BILLING: 'billing',
  CUSTOM: 'custom',
}

export const SYSTEM_ROLES = Object.values(ROLES)
