import { NavLink } from 'react-router-dom'

const tabs = [
  { label: 'Doctors', to: '/admin/staff', end: true },
  { label: 'Specializations', to: '/admin/staff/specializations' },
  { label: 'Availability', to: '/admin/staff/availability' },
]

/** Moves between the doctor management pages, which share one sidebar item. */
export default function DoctorModuleTabs() {
  return (
    <nav className="flex gap-1 mb-5 border-b border-divider overflow-x-auto" aria-label="Doctor management">
      {tabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          className={({ isActive }) =>
            `px-3.5 py-2.5 border-b-2 font-medium whitespace-nowrap ${isActive ? 'border-b-primary text-primary' : 'border-b-transparent text-muted hover:text-body-text'}`
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
  )
}
