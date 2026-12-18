import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, ChevronDown, LogOut, Menu } from 'lucide-react'
import { getInitials } from '../../features/clinical/clinicalFormatters.js'

export default function Navbar({ title, receptionist, onMenu, onLogout }) {
  const navigate = useNavigate()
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
    <header className="flex h-16 shrink-0 items-center gap-3 border-b border-divider bg-white px-4 sm:px-6">
      <button
        type="button"
        onClick={onMenu}
        aria-label="Open receptionist menu"
        className="inline-flex size-9 items-center justify-center rounded-[8px] text-body-text hover:bg-table-header lg:hidden"
      >
        <Menu aria-hidden="true" className="size-5" />
      </button>

      <p className="hidden min-w-0 items-center gap-2 text-[13px] text-muted sm:flex">
        <span>Home</span>
        <span aria-hidden="true">/</span>
        <span className="truncate font-semibold text-body-text">{title}</span>
      </p>

      <div className="ml-auto flex min-w-0 items-center gap-2 sm:gap-3">
        <div className="relative" ref={noticesRef}>
          <button
            type="button"
            aria-label="Notifications"
            aria-expanded={noticesOpen}
            onClick={() => {
              setNoticesOpen((open) => !open)
              setProfileOpen(false)
            }}
            className="inline-flex size-9 items-center justify-center rounded-[8px] border border-divider bg-white text-body-text hover:bg-table-header"
          >
            <Bell aria-hidden="true" className="size-4 text-warning" />
          </button>
          {noticesOpen && (
            <div className="absolute right-0 z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-[12px] border border-divider bg-white p-4 shadow-[0_12px_30px_rgba(15,23,42,0.1)]">
              <p className="text-[13px] font-semibold text-body-text">Notifications</p>
              <p className="mt-1 text-[12px] leading-5 text-muted">No new front desk notices.</p>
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
            className="flex items-center gap-2 rounded-[10px] py-1 pr-1.5 pl-1 hover:bg-table-header"
          >
            <span className="inline-flex size-8 items-center justify-center rounded-full bg-primary-light text-[12px] font-semibold text-primary">
              {getInitials(receptionist?.name)}
            </span>
            <span className="hidden text-[13px] font-semibold text-body-text sm:inline">
              {receptionist?.name || 'Receptionist'}
            </span>
            <ChevronDown aria-hidden="true" className="size-4 text-muted" />
          </button>
          {profileOpen && (
            <div
              role="menu"
              className="absolute right-0 z-30 mt-2 w-48 rounded-[10px] border border-divider bg-white p-1 shadow-[0_12px_30px_rgba(15,23,42,0.1)]"
            >
              <p className="px-3 py-2 text-[12px] text-muted">Front Desk</p>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setProfileOpen(false)
                  navigate('/receptionist')
                }}
                className="flex w-full items-center gap-2 rounded-[8px] px-3 py-2 text-[13px] font-medium text-body-text hover:bg-table-header"
              >
                Front Desk
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={onLogout}
                className="flex w-full items-center gap-2 rounded-[8px] px-3 py-2 text-[13px] font-medium text-danger hover:bg-danger-light"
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
