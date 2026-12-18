export const billingNavigation = [
  { label: 'Overview', to: '/billing-staff/billing', end: true, icon: 'overview' },
  { label: 'Billing History', to: '/billing-staff/billing/history', icon: 'history' },
  { label: 'Payments', to: '/billing-staff/billing/payments', icon: 'payments' },
  { label: 'Billing Counter', to: '/billing-staff/billing/counter', icon: 'counter' },
  { label: 'Generate Invoice', to: '/billing-staff/billing/new', icon: 'invoice' },
]

export function findBillingNavItem(pathname) {
  if (pathname.includes('/billing/invoices/')) {
    return { label: 'Invoice Details', to: pathname, icon: 'invoice' }
  }

  const exact = billingNavigation.find((item) => item.to === pathname)
  if (exact) return exact

  return billingNavigation
    .filter((item) => !item.end && pathname.startsWith(`${item.to}/`))
    .sort((a, b) => b.to.length - a.to.length)[0] ?? billingNavigation[0]
}
