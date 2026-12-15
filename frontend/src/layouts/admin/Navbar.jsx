import { useEffect, useRef, useState } from 'react'
import { Bell, ChevronDown, LogOut, Menu } from 'lucide-react'
import SearchBar from '../../components/common/SearchBar.jsx'

export default function Navbar({ title, admin, onMenu, onLogout }) {
  const [query, setQuery] = useState('')
  const [noticesOpen, setNoticesOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const noticesRef = useRef(null)
  const profileRef = useRef(null)

  useEffect(() => {
    function closeOnOutsideClick(event) {
      if (!noticesRef.current?.contains(event.target)) setNoticesOpen(false)
      if (!profileRef.current?.contains(event.target)) setProfileOpen(false)
    }

    document.addEventListener('mousedown', closeOnOutsideClick)
    return () => document.removeEventListener('mousedown', closeOnOutsideClick)
  }, [])

  return (
    <header className="flex h-16 shrink-0 items-center gap-3 border-b border-divider bg-white px-4 sm:px-5">
      <button
        type="button"
        onClick={onMenu}
        aria-label="Open admin menu"
        className="inline-flex size-9 items-center justify-center rounded-[8px] text-body-text hover:bg-table-header lg:hidden"
      >
        <Menu aria-hidden="true" className="size-5" />
      </button>

      <p className="hidden min-w-0 items-center gap-2 text-[13px] text-muted sm:flex">
        <span>Administration</span>
        <span aria-hidden="true">/</span>
        <span className="truncate font-medium text-body-text">{title}</span>
      </p>

      <div className="ml-auto flex min-w-0 items-center gap-2 sm:gap-3">
        <div className="hidden w-[280px] md:block">
          <SearchBar
            value={query}
            onChange={setQuery}
            placeholder="Search patients, logs, EHR..."
            label="Search admin records"
          />
        </div>

        <div className="relative" ref={noticesRef}>
          <button
            type="button"
            aria-label="Notifications"
            aria-expanded={noticesOpen}
            onClick={() => {
              setNoticesOpen((open) => !open)
              setProfileOpen(false)
            }}
            className="relative inline-flex size-9 items-center justify-center rounded-[8px] text-body-text hover:bg-table-header"
          >
            <Bell aria-hidden="true" className="size-4" />
            <span className="absolute top-2 right-2 size-2 rounded-full bg-danger" />
          </button>
          {noticesOpen && (
            <div className="absolute right-0 z-20 mt-2 w-72 rounded-[10px] border border-divider bg-white p-3 shadow-[0_12px_30px_rgba(15,23,42,0.08)]">
              <p className="text-[13px] font-semibold text-body-text">Notifications</p>
              <p className="mt-2 text-[13px] leading-5 text-muted">
                No live notifications yet. This panel is ready for the admin notification feed.
              </p>
            </div>
          )}
        </div>

        <div className="relative" ref={profileRef}>
          <button
            type="button"
            aria-expanded={profileOpen}
            aria-haspopup="menu"
            onClick={() => {
              setProfileOpen((open) => !open)
              setNoticesOpen(false)
            }}
            className="flex items-center gap-2 rounded-[10px] py-1 pr-1 pl-1 hover:bg-table-header"
          >
            <span className="inline-flex size-8 items-center justify-center rounded-full bg-primary-light text-[12px] font-semibold text-primary">
              {initials(admin?.name)}
            </span>
            <span className="hidden text-left sm:block">
              <span className="block text-[13px] leading-4 font-semibold text-body-text">{shortName(admin?.name)}</span>
              <span className="block text-[11px] leading-4 text-muted">{admin?.role}</span>
            </span>
            <ChevronDown aria-hidden="true" className="size-4 text-muted" />
          </button>
          {profileOpen && (
            <div
              role="menu"
              className="absolute right-0 z-20 mt-2 w-44 rounded-[10px] border border-divider bg-white p-1 shadow-[0_12px_30px_rgba(15,23,42,0.08)]"
            >
              <button
                type="button"
                role="menuitem"
                onClick={onLogout}
                className="flex w-full items-center gap-2 rounded-[8px] px-3 py-2 text-[13px] font-medium text-body-text hover:bg-table-header"
              >
                <LogOut aria-hidden="true" className="size-4" />
                Log out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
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

function shortName(name = '') {
  const parts = name.replace(/^Dr\.\s*/, '').split(' ')
  if (parts.length < 2) return name
  return `Dr. ${parts[parts.length - 1]}`
}
