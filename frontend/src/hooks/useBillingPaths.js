import { useLocation } from 'react-router-dom'

/** Billing page addresses for the portal (admin, billing staff, or receptionist) the user is in. */
export default function useBillingPaths() {
  const { pathname } = useLocation()
  const home = pathname.startsWith('/admin')
    ? '/admin/billing'
    : pathname.startsWith('/billing-staff')
      ? '/billing-staff/billing'
      : '/receptionist/billing'
  const create = `${home}/new`
  const history = `${home}/history`
  const invoice = (id) => `${home}/invoices/${encodeURIComponent(id)}`

  return {
    home,
    create,
    walkIn: `${create}?walkin=1`,
    billVisit: (appointmentId) => `${create}?appointment=${encodeURIComponent(appointmentId)}`,
    invoice,
    collect: (id) => `${invoice(id)}?pay=1`,
    history,
    patientBills: (patientId) => `${history}?patient=${encodeURIComponent(patientId)}`,
    payments: `${home}/payments`,
    counter: `${home}/counter`,
  }
}
