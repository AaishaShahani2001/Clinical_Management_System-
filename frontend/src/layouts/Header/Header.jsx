import { useEffect, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { LayoutDashboard, LogOut, Menu, Plus, UserRound, X } from 'lucide-react'
import useAuth from '../../hooks/useAuth.js'
import { ROLES } from '../../utils/roles.js'

const dashboards = {
  [ROLES.PATIENT]: '/patient',
  [ROLES.RECEPTIONIST]: '/receptionist',
  [ROLES.DOCTOR]: '/doctor',
  [ROLES.BILLING_STAFF]: '/billing-staff/billing',
  [ROLES.CLINIC_ADMINISTRATOR]: '/admin',
}

const profiles = {
  [ROLES.PATIENT]: '/patient/profile',
}

const secondaryLink = 'inline-flex h-10 items-center justify-center rounded-[6px] border border-divider bg-white px-4 text-[14px] font-medium text-body-text hover:bg-table-header'
const menuItem = 'flex items-center gap-2 rounded-[8px] px-2 py-2 text-left text-label font-medium hover:bg-table-header'

function linkClass(active) {
  return `text-label font-medium ${active ? 'text-primary' : 'text-body-text hover:text-primary'}`
}

export default function Header() {
  const { user, signOut } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)

  useEffect(() => {
    if (!profileOpen && !mobileOpen) return undefined

    function onKey(event) {
      if (event.key !== 'Escape') return
      setProfileOpen(false)
      setMobileOpen(false)
    }

    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [profileOpen, mobileOpen])

  function logout() {
    signOut()
    setProfileOpen(false)
    setMobileOpen(false)
  }

  function closeMobile() {
    setMobileOpen(false)
  }

  return (
    <header className="sticky top-0 z-30 border-b border-divider bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/" className="flex min-w-0 items-center gap-2.5" onClick={closeMobile}>
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-primary text-white">
            <Plus aria-hidden="true" className="size-4" strokeWidth={2.4} />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[15px] leading-5 font-semibold">CuraClinic</span>
            <span className="block text-[10px] tracking-[0.14em] text-muted">CLINICAL SUITE</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex" aria-label="Page">
          <PageLinks />
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <AuthControls
              user={user}
              profileOpen={profileOpen}
              onToggleProfile={() => setProfileOpen((open) => !open)}
              onCloseProfile={() => setProfileOpen(false)}
              onLogout={logout}
              onNavigate={() => setProfileOpen(false)}
            />
          ) : (
            <GuestLinks className="hidden sm:flex" onNavigate={closeMobile} />
          )}
          <button
            type="button"
            className="inline-flex size-10 items-center justify-center rounded-[6px] border border-divider text-body-text md:hidden"
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            onClick={() => {
              setMobileOpen((open) => !open)
              setProfileOpen(false)
            }}
          >
            {mobileOpen ? <X aria-hidden="true" className="size-5" /> : <Menu aria-hidden="true" className="size-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-divider bg-white px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-3" aria-label="Mobile">
            <PageLinks onNavigate={closeMobile} />
          </nav>
          {!user && (
            <div className="mt-4 border-t border-divider pt-4 sm:hidden">
              <GuestLinks stacked onNavigate={closeMobile} />
            </div>
          )}
        </div>
      )}
    </header>
  )
}

function PageLinks({ onNavigate }) {
  return (
    <>
      <NavLink to="/" end className={({ isActive }) => linkClass(isActive)} onClick={onNavigate}>
        Home
      </NavLink>
      <NavLink to="/about" className={({ isActive }) => linkClass(isActive)} onClick={onNavigate}>
        About Us
      </NavLink>
      <NavLink to="/contact" className={({ isActive }) => linkClass(isActive)} onClick={onNavigate}>
        Contact Us
      </NavLink>
    </>
  )
}

function GuestLinks({ onNavigate, stacked = false, className = '' }) {
  const layout = stacked ? 'flex flex-col gap-2' : 'items-center gap-2'
  return (
    <div className={`${layout} ${className}`}>
      <Link to="/signup" className={stacked ? `${secondaryLink} w-full` : secondaryLink} onClick={onNavigate}>
        Sign Up
      </Link>
    </div>
  )
}

function AuthControls({ user, profileOpen, onToggleProfile, onCloseProfile, onLogout, onNavigate }) {
  const profileRef = useRef(null)

  useEffect(() => {
    if (!profileOpen) return undefined

    function onPointer(event) {
      if (!profileRef.current?.contains(event.target)) onCloseProfile()
    }

    document.addEventListener('pointerdown', onPointer)
    return () => document.removeEventListener('pointerdown', onPointer)
  }, [profileOpen, onCloseProfile])

  const dashboard = dashboards[user.role]
  const profile = profiles[user.role]

  return (
    <div className="relative" ref={profileRef}>
      <button
        type="button"
        className="inline-flex size-10 items-center justify-center rounded-full border border-divider bg-primary-light text-primary"
        aria-haspopup="menu"
        aria-expanded={profileOpen}
        aria-label="Account menu"
        onClick={onToggleProfile}
      >
        <UserRound aria-hidden="true" className="size-5" />
      </button>
      {profileOpen && (
        <div role="menu" className="absolute right-0 z-40 mt-2 w-56 rounded-[12px] border border-divider bg-white p-2 text-body-text shadow-lg">
          <p className="px-2 py-1.5 text-label font-semibold">{user.name || 'Signed in'}</p>
          <p className="px-2 pb-2 text-[12px] text-muted">{user.role}</p>
          {profile && (
            <Link role="menuitem" to={profile} className={menuItem} onClick={onNavigate}>
              <UserRound aria-hidden="true" className="size-4" />
              My Profile
            </Link>
          )}
          {dashboard && (
            <Link role="menuitem" to={dashboard} className={menuItem} onClick={onNavigate}>
              <LayoutDashboard aria-hidden="true" className="size-4" />
              Dashboard
            </Link>
          )}
          <button type="button" role="menuitem" className={`${menuItem} w-full`} onClick={onLogout}>
            <LogOut aria-hidden="true" className="size-4" />
            Logout
          </button>
        </div>
      )}
    </div>
  )
}
