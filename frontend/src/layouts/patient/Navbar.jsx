import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, ChevronDown, LogOut, Menu, UserRound } from 'lucide-react'
import SearchBar from '../../components/common/SearchBar.jsx'
import { getInitials } from '../../features/clinical/clinicalFormatters.js'
import { initialPatientNotifications } from '../../features/clinical/mockClinicalData.js'
import useClinical from '../../features/clinical/useClinical.js'

export default function Navbar({ title, patient, onMenu, onLogout }) {
  const navigate = useNavigate()
  const { consultations, prescriptions } = useClinical()
  const [query, setQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [noticesOpen, setNoticesOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [notifications, setNotifications] = useState(initialPatientNotifications)

  const searchRef = useRef(null)
  const noticesRef = useRef(null)
  const profileRef = useRef(null)

  useEffect(() => {
    function closeOnOutsideClick(event) {
      if (!searchRef.current?.contains(event.target)) setSearchOpen(false)
      if (!noticesRef.current?.contains(event.target)) setNoticesOpen(false)
      if (!profileRef.current?.contains(event.target)) setProfileOpen(false)
    }

    document.addEventListener('mousedown', closeOnOutsideClick)
    return () => document.removeEventListener('mousedown', closeOnOutsideClick)
  }, [])

  const unreadCount = notifications.filter((item) => !item.read).length

  // Patient-specific access restriction: search only the signed-in patient's own records.
  const searchResults = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return []

    const myConsults = consultations
      .filter((c) => c.patientId === patient?.id)
      .filter((c) =>
        [c.id, c.diagnosis, c.chiefComplaint, c.doctorName].some((v) =>
          String(v).toLowerCase().includes(term),
        ),
      )
      .slice(0, 3)
      .map((c) => ({
        key: `cn-${c.id}`,
        title: c.diagnosis || c.chiefComplaint,
        subtitle: `Consultation · ${c.date}`,
        to: '/patient/consultations',
      }))

    const myPrescriptions = prescriptions
      .filter((rx) => rx.patientId === patient?.id && rx.status !== 'Draft')
      .filter(
        (rx) =>
          [rx.id, rx.diagnosis].some((v) => String(v).toLowerCase().includes(term)) ||
          rx.medicines.some((m) => m.name.toLowerCase().includes(term)),
      )
      .slice(0, 3)
      .map((rx) => ({
        key: `rx-${rx.id}`,
        title: `${rx.id} · ${rx.medicines.map((m) => m.name).join(', ')}`,
        subtitle: `Prescription · ${rx.status}`,
        to: '/patient/prescriptions',
      }))

    return [...myConsults, ...myPrescriptions]
  }, [query, consultations, prescriptions, patient?.id])

  function markAsRead(id) {
    setNotifications((current) =>
      current.map((item) => (item.id === id ? { ...item, read: true } : item)),
    )
  }

  function markAllRead() {
    setNotifications((current) => current.map((item) => ({ ...item, read: true })))
  }

  return (
    <header className="flex h-16 shrink-0 items-center gap-3 border-b border-divider bg-white px-4 sm:px-6">
      <button
        type="button"
        onClick={onMenu}
        aria-label="Open patient menu"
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
        <div className="relative hidden w-[260px] md:block lg:w-[300px]" ref={searchRef}>
          <SearchBar
            value={query}
            onChange={(value) => {
              setQuery(value)
              setSearchOpen(Boolean(value.trim()))
            }}
            onFocus={() => {
              if (query.trim()) setSearchOpen(true)
            }}
            placeholder="Search my records, prescriptions..."
            label="Search my health records"
          />
          {searchOpen && query.trim() && (
            <div className="absolute right-0 left-0 z-30 mt-2 rounded-[10px] border border-divider bg-white p-1.5 shadow-[0_12px_30px_rgba(15,23,42,0.1)]">
              {searchResults.length === 0 ? (
                <p className="px-3 py-2 text-[13px] text-muted">No matching records found.</p>
              ) : (
                searchResults.map((result) => (
                  <button
                    key={result.key}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false)
                      setQuery('')
                      navigate(result.to)
                    }}
                    className="flex w-full flex-col rounded-[8px] px-3 py-2 text-left hover:bg-table-header"
                  >
                    <span className="text-[13px] font-semibold text-body-text">{result.title}</span>
                    <span className="truncate text-[12px] text-muted">{result.subtitle}</span>
                  </button>
                ))
              )}
            </div>
          )}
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
            className="relative inline-flex size-9 items-center justify-center rounded-[8px] border border-divider bg-white text-body-text hover:bg-table-header"
          >
            <Bell aria-hidden="true" className="size-4 text-warning" />
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 inline-flex min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[10px] leading-4 font-semibold text-white">
                {unreadCount}
              </span>
            )}
          </button>
          {noticesOpen && (
            <div className="absolute right-0 z-30 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-[12px] border border-divider bg-white shadow-[0_12px_30px_rgba(15,23,42,0.1)]">
              <div className="flex items-center justify-between border-b border-divider px-4 py-3">
                <p className="text-[13px] font-semibold text-body-text">Notifications</p>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="text-[12px] font-medium text-primary hover:text-primary-dark"
                  >
                    Mark all as read
                  </button>
                )}
              </div>
              <div className="max-h-80 divide-y divide-divider overflow-y-auto">
                {notifications.map((notice) => (
                  <div
                    key={notice.id}
                    className={`flex items-start justify-between gap-3 px-4 py-3 ${
                      notice.read ? 'bg-white' : 'bg-primary-light/40'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-body-text">{notice.title}</p>
                      <p className="mt-0.5 text-[12px] text-muted">{notice.detail}</p>
                      <p className="mt-1 text-[11px] text-muted">{notice.time}</p>
                    </div>
                    {!notice.read && (
                      <button
                        type="button"
                        onClick={() => markAsRead(notice.id)}
                        className="shrink-0 text-[11px] font-medium text-primary hover:underline"
                      >
                        Mark as read
                      </button>
                    )}
                  </div>
                ))}
              </div>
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
              {getInitials(patient?.name)}
            </span>
            <span className="hidden text-[13px] font-semibold text-body-text sm:inline">
              {patient?.name || 'Patient'}
            </span>
            <ChevronDown aria-hidden="true" className="size-4 text-muted" />
          </button>
          {profileOpen && (
            <div
              role="menu"
              className="absolute right-0 z-30 mt-2 w-48 rounded-[10px] border border-divider bg-white p-1 shadow-[0_12px_30px_rgba(15,23,42,0.1)]"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setProfileOpen(false)
                  navigate('/patient/profile')
                }}
                className="flex w-full items-center gap-2 rounded-[8px] px-3 py-2 text-[13px] font-medium text-body-text hover:bg-table-header"
              >
                <UserRound aria-hidden="true" className="size-4" />
                My Profile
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
