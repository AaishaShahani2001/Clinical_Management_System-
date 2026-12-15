export const adminNavigation = [
  {
    label: 'Core',
    items: [
      { label: 'Dashboard', to: '/admin', end: true },
    ],
  },
  {
    label: 'Administration & Users',
    items: [
      { label: 'User Management', to: '/admin/users' },
      { label: 'Role Management', to: '/admin/roles' },
    ],
  },
  {
    label: 'Clinical Operations',
    items: [
      { label: 'Doctor & Staff Management', to: '/admin/staff' },
      { label: 'Patient Management', to: '/admin/patients' },
      { label: 'Appointment Management', to: '/admin/appointments' },
      { label: 'Medical Records', to: '/admin/records' },
    ],
  },
  {
    label: 'System & Insights',
    items: [
      { label: 'Billing & Payments', to: '/admin/billing' },
      { label: 'Clinic Settings', to: '/admin/settings' },
      { label: 'Reports & Analytics', to: '/admin/reports' },
      { label: 'Audit Logs', to: '/admin/audit' },
    ],
  },
]

export function flattenAdminNavigation() {
  return adminNavigation.flatMap((group) => group.items)
}

export function findAdminNavItem(pathname) {
  return flattenAdminNavigation().find((item) => item.to === pathname)
}
