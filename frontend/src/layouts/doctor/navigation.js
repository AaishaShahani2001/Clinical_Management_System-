export const doctorNavigation = [
  { label: 'Dashboard', to: '/doctor', end: true, icon: 'dashboard' },
  { label: 'My Appointments', to: '/doctor/appointments', icon: 'appointments' },
  { label: 'Consultations', to: '/doctor/consultations', icon: 'consultations' },
  { label: 'Consultation History', to: '/doctor/consultation-history', icon: 'history' },
  { label: 'Medical Records', to: '/doctor/medical-records', icon: 'records' },
  { label: 'Prescriptions', to: '/doctor/prescriptions', icon: 'prescriptions' },
  { label: 'Rx History', to: '/doctor/rx-history', icon: 'rxHistory' },
]

export function findDoctorNavItem(pathname) {
  const exact = doctorNavigation.find((item) => item.to === pathname)
  if (exact) return exact

  return doctorNavigation
    .filter((item) => item.to !== '/doctor' && pathname.startsWith(`${item.to}/`))
    .sort((a, b) => b.to.length - a.to.length)[0] ?? doctorNavigation[0]
}
