import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import {
  BarChart3,
  CalendarDays,
  ChevronDown,
  CreditCard,
  FileText,
  History,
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
  audit: ScrollText,
  '/admin/audit': History,
  '/admin/audit/logs': ScrollText,
}

export default function Sidebar({ collapsed, admin, onCollapse, onNavigate }) {
  const { pathname } = useLocation()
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
              {group.items.map((item) => (
                <SidebarEntry
                  key={`${item.to || item.label}-${pathname}`}
                  item={item}
                  collapsed={collapsed}
                  onNavigate={onNavigate}
                />
              ))}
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

function childIsCurrent(pathname, to) {
  return pathname === to || pathname.startsWith(`${to}/`)
}

function SidebarEntry({ item, collapsed, onNavigate }) {
  const { pathname } = useLocation()
  const childActive = item.children?.some((child) => childIsCurrent(pathname, child.to))
  const [open, setOpen] = useState(childActive)

  if (!item.children?.length) {
    const Icon = icons[item.to] ?? LayoutDashboard
    return (
      <li>
        <NavLink
          to={item.to}
          end={item.end}
          title={item.label}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13px] leading-5 font-medium transition-colors ${
              collapsed ? 'justify-center' : ''
            } ${isActive ? 'bg-primary text-white' : 'text-body-text hover:bg-table-header'}`
          }
        >
          <Icon aria-hidden="true" className="size-4 shrink-0" />
          {!collapsed && <span className="truncate">{item.label}</span>}
        </NavLink>
      </li>
    )
  }

  const Icon = icons[item.icon] ?? ScrollText
  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        title={item.label}
        onClick={() => setOpen((current) => !current)}
        className={`flex w-full items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13px] leading-5 font-medium transition-colors ${
          collapsed ? 'justify-center' : ''
        } ${childActive ? 'bg-primary-light text-primary' : 'text-body-text hover:bg-table-header'}`}
      >
        <Icon aria-hidden="true" className="size-4 shrink-0" />
        {!collapsed && <span className="min-w-0 flex-1 truncate text-left">{item.label}</span>}
        {!collapsed && (
          <ChevronDown aria-hidden="true" className={`size-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
        )}
      </button>
      {open && (
        <ul className={`mt-1 flex flex-col gap-1 ${collapsed ? '' : 'ml-4 border-l border-divider pl-2'}`}>
          {item.children.map((child) => {
            const ChildIcon = icons[child.to] ?? ScrollText
            return (
              <li key={child.to}>
                <NavLink
                  to={child.to}
                  end
                  title={child.label}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13px] leading-5 font-medium transition-colors ${
                      collapsed ? 'justify-center' : ''
                    } ${isActive ? 'bg-primary text-white' : 'text-body-text hover:bg-table-header'}`
                  }
                >
                  <ChildIcon aria-hidden="true" className="size-4 shrink-0" />
                  {!collapsed && <span className="truncate">{child.label}</span>}
                </NavLink>
              </li>
            )
          })}
        </ul>
      )}
    </li>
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
