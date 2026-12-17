import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Bell, ChevronDown, Plus } from 'lucide-react'
import SearchBar from '../../components/common/SearchBar.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { initials } from '../../utils/helpers.js'

function useClickOutside(ref, handler) {
  useEffect(() => {
    const listener = (e) => { if (ref.current && !ref.current.contains(e.target)) handler() }
    document.addEventListener('mousedown', listener)
    return () => document.removeEventListener('mousedown', listener)
  }, [ref, handler])
}

function NotificationBell({ notifications, notifier }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useClickOutside(ref, () => setOpen(false))
  const unread = notifications.filter((n) => !n.read).length

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label="Notifications"
        onClick={() => setOpen((o) => !o)}
        className="relative flex size-10 items-center justify-center rounded-md border border-divider bg-white text-muted hover:bg-table-header"
      >
        <Bell size={18} className="text-warning" />
        {unread > 0 && (
          <span className="absolute -top-2 -right-2 flex size-5 items-center justify-center rounded-full bg-danger text-[11px] font-semibold text-white">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-[360px] max-w-[90vw] overflow-hidden rounded-lg border border-divider bg-white shadow-xl">
          <div className="flex items-center justify-between px-4 py-3">
            <h3 className="text-section-heading font-medium text-slate-900">Notifications</h3>
            <button type="button" onClick={notifier.markAllRead} className="text-label font-medium text-primary hover:underline">
              Mark all as read
            </button>
          </div>
          <ul className="max-h-[360px] overflow-y-auto">
            {notifications.map((n) => (
              <li key={n.id} className={`px-4 py-3 ${n.read ? 'bg-white' : 'bg-primary-light'}`}>
                <p className="text-body font-medium text-slate-900">{n.title}</p>
                <p className="text-label text-muted">{n.text}</p>
                <div className="flex items-center justify-between">
                  <span className="text-label text-muted">{n.time}</span>
                  {!n.read && (
                    <button type="button" onClick={() => notifier.markRead(n.id)} className="text-label font-medium text-primary hover:underline">
                      Mark as read
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

function UserMenu({ user, onLogout }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useClickOutside(ref, () => setOpen(false))
  return (
    <div ref={ref} className="relative flex items-center gap-3">
      <span className="flex size-9 items-center justify-center rounded-full bg-primary-light text-label font-semibold text-primary">
        {initials(user.name)}
      </span>
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex items-center gap-1 text-body font-medium text-slate-900">
        {user.name} <ChevronDown size={14} />
      </button>
      {open && (
        <div className="absolute top-full right-0 z-40 mt-2 w-44 rounded-lg border border-divider bg-white py-1 shadow-xl">
          <button type="button" onClick={onLogout} className="w-full px-4 py-2 text-left text-body text-danger hover:bg-table-header">
            Logout
          </button>
        </div>
      )}
    </div>
  )
}

/**
 * Shared dashboard shell (sidebar + top bar). Used by the doctor and patient layouts.
 * props: navItems [{label, to, icon}], subtitle (text under the user's name in the sidebar),
 *        notifications, notifier, pageLabels (extra breadcrumb labels by path prefix)
 */
export default function AppShell({ navItems, subtitle, notifications, notifier }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [search, setSearch] = useState('')

  const current = [...navItems].sort((a, b) => b.to.length - a.to.length).find((i) => pathname.startsWith(i.to))
  const handleLogout = () => { logout(); navigate('/login', { replace: true }) }

  return (
    <div className="flex min-h-screen bg-app-background">
      <aside className="sticky top-0 hidden h-screen w-[250px] shrink-0 flex-col border-r border-divider bg-white p-4 md:flex">
        <Link to="/" className="mb-6 flex items-center gap-3 px-1">
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-white"><Plus size={18} strokeWidth={3} /></span>
          <span>
            <span className="block text-section-heading leading-5 font-semibold text-slate-900">CuraClinic</span>
            <span className="block text-[10px] tracking-[0.15em] text-muted">CLINICAL SUITE</span>
          </span>
        </Link>
        <nav className="flex flex-1 flex-col gap-1">
          {navItems.map(({ label, to, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-md px-3 py-2.5 text-body font-medium transition-colors ${
                  isActive ? 'bg-primary text-white' : 'text-body-text hover:bg-table-header'
                }`}
            >
              <Icon size={16} /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-3 border-t border-divider pt-4">
          <span className="flex size-9 items-center justify-center rounded-full bg-primary-light text-label font-semibold text-primary">{initials(user.name)}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-body font-semibold text-slate-900">{user.name}</p>
            <p className="truncate text-label text-muted">{subtitle}</p>
          </div>
          <button type="button" onClick={handleLogout} className="text-label font-medium text-danger hover:underline">Logout</button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-divider bg-white px-6 py-3">
          <p className="hidden text-body text-muted sm:block">
            Home / <span className="font-semibold text-slate-900">{current?.label ?? 'Dashboard'}</span>
          </p>
          <div className="mx-auto w-full max-w-[420px]">
            <SearchBar value={search} onChange={setSearch} placeholder="Search patients, records..." />
          </div>
          <div className="flex items-center gap-4">
            <NotificationBell notifications={notifications} notifier={notifier} />
            <UserMenu user={user} onLogout={handleLogout} />
          </div>
        </header>
        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
