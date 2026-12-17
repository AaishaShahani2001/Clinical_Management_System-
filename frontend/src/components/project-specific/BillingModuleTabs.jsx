import { NavLink } from 'react-router-dom'
import useBillingPaths from '../../hooks/useBillingPaths.js'

/** Moves between the billing pages, which share one sidebar item. */
export default function BillingModuleTabs() {
  const paths = useBillingPaths()
  const tabs = [
    { label: 'Overview', to: paths.home, end: true },
    { label: 'Billing History', to: paths.history },
    { label: 'Payments', to: paths.payments },
    { label: 'Billing Counter', to: paths.counter },
  ]

  return (
    <nav className="module-tabs" aria-label="Billing and payments">
      {tabs.map((tab) => (
        <NavLink key={tab.to} to={tab.to} end={tab.end} className={({ isActive }) => (isActive ? 'active' : '')}>
          {tab.label}
        </NavLink>
      ))}
    </nav>
  )
}
