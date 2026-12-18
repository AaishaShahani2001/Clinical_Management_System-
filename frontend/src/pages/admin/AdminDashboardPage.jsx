import { Link } from 'react-router-dom'
import Dashboard from './Dashboard/Dashboard.jsx'

const doctorLinks = [
  { to: '/admin/staff', label: 'Doctors', detail: 'Profiles, status, and records' },
  { to: '/admin/staff/new', label: 'Add Doctor', detail: 'Create a doctor profile' },
  { to: '/admin/staff/specializations', label: 'Specializations', detail: 'Clinic specialties' },
  { to: '/admin/staff/availability', label: 'Availability', detail: 'Schedules and leave' },
]

const reportLinks = [
  { to: '/admin/reports', label: 'Charts & Reports', detail: 'Collections, appointments, and unpaid invoices' },
]

function AdminDashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      <Dashboard />

      <section className="rounded-[12px] border border-divider bg-white p-6">
        <p className="text-[11px] font-semibold tracking-[0.12em] text-primary uppercase">
          Doctor Management
        </p>
        <h2 className="mt-2 text-page-title font-semibold text-body-text">Doctor & Staff</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {doctorLinks.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="rounded-[10px] border border-divider px-4 py-3 hover:border-primary hover:bg-primary-light"
            >
              <span className="block text-body font-semibold text-body-text">{item.label}</span>
              <span className="mt-1 block text-label text-muted">{item.detail}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="rounded-[12px] border border-divider bg-white p-6">
        <p className="text-[11px] font-semibold tracking-[0.12em] text-primary uppercase">
          Reports
        </p>
        <h2 className="mt-2 text-page-title font-semibold text-body-text">Reports & Analytics</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {reportLinks.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="rounded-[10px] border border-divider px-4 py-3 hover:border-primary hover:bg-primary-light"
            >
              <span className="block text-body font-semibold text-body-text">{item.label}</span>
              <span className="mt-1 block text-label text-muted">{item.detail}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}

export default AdminDashboardPage
