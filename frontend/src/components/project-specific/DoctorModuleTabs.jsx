import { NavLink } from 'react-router-dom'

const tabs = [
  { label: 'Doctors', to: '/admin/staff', end: true },
  { label: 'Specializations', to: '/admin/staff/specializations' },
  { label: 'Availability', to: '/admin/staff/availability' },
]

/** Moves between the doctor management pages, which share one sidebar item. */
export default function DoctorModuleTabs() {
  return (
    <nav className="module-tabs" aria-label="Doctor management">
      {tabs.map((tab) => (
        <NavLink key={tab.to} to={tab.to} end={tab.end} className={({ isActive }) => (isActive ? 'active' : '')}>
          {tab.label}
        </NavLink>
      ))}
    </nav>
  )
}
