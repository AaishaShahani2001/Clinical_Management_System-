export const patientNavigation = [
  { label: 'Dashboard', to: '/patient', end: true, icon: 'dashboard' },
  { label: 'My Profile', to: '/patient/profile', icon: 'profile' },
  { label: 'Medical Record', to: '/patient/medical-record', icon: 'record' },
  { label: 'Consultations', to: '/patient/consultations', icon: 'consultations' },
  { label: 'Prescriptions', to: '/patient/prescriptions', icon: 'prescriptions' },
]

export function findPatientNavItem(pathname) {
  const exact = patientNavigation.find((item) => item.to === pathname)
  if (exact) return exact

  return patientNavigation
    .filter((item) => item.to !== '/patient' && pathname.startsWith(`${item.to}/`))
    .sort((a, b) => b.to.length - a.to.length)[0] ?? patientNavigation[0]
}
