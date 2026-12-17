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
      {
        label: 'Audit Management',
        icon: 'audit',
        children: [
          { label: 'Audit History', to: '/admin/audit' },
          { label: 'Audit Logs', to: '/admin/audit/logs' },
        ],
      },
    ],
  },
]

export function flattenAdminNavigation() {
  return adminNavigation.flatMap((group) => group.items.flatMap((item) => (
    item.children?.length ? item.children : [item]
  )))
}

export function findAdminNavItem(pathname) {
  const items = flattenAdminNavigation()
  const exact = items.find((item) => item.to === pathname)
  if (exact) return exact

  return items
    .filter((item) => item.to !== '/admin' && pathname.startsWith(`${item.to}/`))
    .sort((left, right) => right.to.length - left.to.length)[0]
}
