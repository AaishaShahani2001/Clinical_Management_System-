import { NavLink } from 'react-router-dom'
import {
  BarChart3,
  CalendarDays,
  CreditCard,
  FileText,
  LayoutDashboard,
  PanelLeftClose,
  Plus,
  ScrollText,
  Settings,
  Shield,
  Stethoscope,
  UserRound,
  Users,
} from 'lucide-react'
import { adminNavigation } from './navigation.js'

const icons = {
  '/admin': LayoutDashboard,
  '/admin/users': Users,
  '/admin/roles': Shield,
  '/admin/staff': Stethoscope,
  '/admin/patients': UserRound,
  '/admin/appointments': CalendarDays,
  '/admin/records': FileText,
  '/admin/billing': CreditCard,
  '/admin/settings': Settings,
  '/admin/reports': BarChart3,
  '/admin/audit': ScrollText,
}

export default function Sidebar({ collapsed, admin, onCollapse, onNavigate }) {
  return (
    <aside
      className={`flex h-full shrink-0 flex-col border-r border-divider bg-white ${
        collapsed ? 'w-[76px]' : 'w-[260px]'
      }`}
    >
      <div className={`flex items-center gap-3 border-b border-divider ${collapsed ? 'justify-center px-3 py-4' : 'px-4 py-4'}`}>
        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-primary text-white">
          <Plus aria-hidden="true" className="size-4" strokeWidth={2.4} />
        </span>
        {!collapsed && (
          <span className="min-w-0">
            <span className="block truncate text-[14px] leading-5 font-semibold text-body-text">Fuchsius</span>
            <span className="block text-[10px] tracking-[0.14em] text-muted">ADMIN PORTAL</span>
          </span>
        )}
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-4" aria-label="Admin">
        {adminNavigation.map((group) => (
          <div key={group.label} className="mb-4">
            {!collapsed && (
              <p className="mb-1.5 px-2 text-[10px] font-semibold tracking-[0.12em] text-muted uppercase">
                {group.label}
              </p>
            )}
            <ul className="flex flex-col gap-1">
              {group.items.map((item) => {
                const Icon = icons[item.to] ?? LayoutDashboard
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      title={item.label}
                      onClick={onNavigate}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13px] leading-5 font-medium transition-colors ${
                          collapsed ? 'justify-center' : ''
                        } ${
                          isActive
                            ? 'bg-primary text-white'
                            : 'text-body-text hover:bg-table-header'
                        }`
                      }
                    >
                      <Icon aria-hidden="true" className="size-4 shrink-0" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-divider p-3">
        <button
          type="button"
          onClick={onCollapse}
          className={`mb-2 flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-[13px] font-medium text-muted hover:bg-table-header hover:text-body-text ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <PanelLeftClose aria-hidden="true" className="size-4 shrink-0" />
          {!collapsed && <span>Collapse sidebar</span>}
        </button>
        <div className={`flex items-center gap-2.5 rounded-[10px] px-2 py-2 ${collapsed ? 'justify-center' : ''}`}>
          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-light text-[12px] font-semibold text-primary">
            {initials(admin?.name)}
          </span>
          {!collapsed && (
            <span className="min-w-0">
              <span className="block truncate text-[13px] leading-5 font-semibold text-body-text">{admin?.name}</span>
              <span className="block truncate text-[12px] leading-4 text-muted">{admin?.role}</span>
            </span>
          )}
        </div>
      </div>
    </aside>
  )
}

function initials(name = '') {
  return name
    .split(' ')
    .filter((part) => part && part !== 'Dr.')
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || 'AD'
}
