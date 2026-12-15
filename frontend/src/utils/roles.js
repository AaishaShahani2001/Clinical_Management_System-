export const ROLES = {
  CLINIC_ADMINISTRATOR: 'Clinic Administrator',
}

export function hasRole(user, allowedRoles = []) {
  return allowedRoles.length === 0 || allowedRoles.includes(user?.role)
}
