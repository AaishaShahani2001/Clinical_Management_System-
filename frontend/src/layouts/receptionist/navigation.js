export const receptionistNavigation = [
  { label: 'Front Desk', to: '/receptionist', end: true, icon: 'desk' },
  { label: 'Patients', to: '/receptionist/patients', icon: 'patients' },
  { label: 'Appointments', to: '/receptionist/appointments', icon: 'appointments' },
  { label: 'Doctor Schedules', to: '/receptionist/appointments/schedule', icon: 'schedules' },
]

export function findReceptionistNavItem(pathname) {
  if (pathname.startsWith('/receptionist/patients/register')) {
    return { label: 'Register Patient', to: '/receptionist/patients/register', icon: 'patients' }
  }
  if (pathname.startsWith('/receptionist/patients/') && pathname.endsWith('/edit')) {
    return { label: 'Edit Patient', to: pathname, icon: 'patients' }
  }

  const exact = receptionistNavigation.find((item) => item.to === pathname)
  if (exact) return exact

  return receptionistNavigation
    .filter((item) => item.to !== '/receptionist' && pathname.startsWith(`${item.to}/`))
    .sort((a, b) => b.to.length - a.to.length)[0] ?? receptionistNavigation[0]
}
