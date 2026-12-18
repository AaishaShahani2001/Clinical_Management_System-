import { NavLink, useLocation } from 'react-router-dom'
import {
  CalendarDays,
  CalendarRange,
  LayoutDashboard,
  LogOut,
  PanelLeftClose,
  Plus,
  Users,
} from 'lucide-react'
import { getInitials } from '../../features/clinical/clinicalFormatters.js'
import { receptionistNavigation } from './navigation.js'

const icons = {
  desk: LayoutDashboard,
  patients: Users,
  appointments: CalendarDays,
  schedules: CalendarRange,
}

export default function Sidebar({ collapsed, receptionist, onCollapse, onNavigate, onLogout }) {
  const { pathname } = useLocation()
  return (
    <aside
      className={`flex h-full shrink-0 flex-col border-r border-divider bg-white transition-[width] ${
        collapsed ? 'w-[76px]' : 'w-[248px]'
      }`}
    >
      <div
        className={`flex items-center gap-3 border-b border-divider ${
          collapsed ? 'justify-center px-3 py-4' : 'px-4 py-4'
        }`}
      >
        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-primary text-white">
          <Plus aria-hidden="true" className="size-4" strokeWidth={2.4} />
        </span>
        {!collapsed && (
          <span className="min-w-0">
            <span className="block truncate text-[14px] leading-5 font-semibold text-body-text">
              CuraClinic
            </span>
            <span className="block text-[10px] tracking-[0.14em] text-muted uppercase">
              Front Desk
            </span>
          </span>
        )}
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-4" aria-label="Receptionist Portal">
        <ul className="flex flex-col gap-1">
          {receptionistNavigation.map((item) => {
            const Icon = icons[item.icon] ?? LayoutDashboard
            return (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  title={item.label}
                  onClick={onNavigate}
                  className={({ isActive }) => {
                    const onSchedule = pathname.startsWith('/receptionist/appointments/schedule')
                    const active = item.to === '/receptionist/appointments' ? isActive && !onSchedule : isActive
                    return `flex items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13px] leading-5 font-medium transition-colors ${
                      collapsed ? 'justify-center' : ''
                    } ${
                      active
                        ? 'bg-primary text-white'
                        : 'text-body-text hover:bg-table-header'
                    }`
                  }}
                >
                  <Icon aria-hidden="true" className="size-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </NavLink>
              </li>
            )
          })}
        </ul>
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

        <div
          className={`flex items-center gap-2.5 rounded-[10px] px-2 py-2 ${
            collapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-light text-[12px] font-semibold text-primary">
              {getInitials(receptionist?.name)}
            </span>
            {!collapsed && (
              <span className="min-w-0">
                <span className="block truncate text-[13px] leading-5 font-semibold text-body-text">
                  {receptionist?.name || 'Receptionist'}
                </span>
                <span className="block truncate text-[11px] leading-4 text-muted">
                  Front Desk
                </span>
              </span>
            )}
          </div>
          {!collapsed && (
            <button
              type="button"
              onClick={onLogout}
              title="Logout"
              className="inline-flex shrink-0 items-center gap-1 rounded-[6px] px-1.5 py-1 text-[12px] font-medium text-danger hover:bg-danger-light"
            >
              <LogOut aria-hidden="true" className="size-3.5 sm:hidden" />
              <span>Logout</span>
            </button>
          )}
        </div>
      </div>
    </aside>
  )
}
