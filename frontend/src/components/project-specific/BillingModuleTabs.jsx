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
    <nav className="flex gap-1 mb-5 border-b border-divider overflow-x-auto" aria-label="Billing and payments">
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
