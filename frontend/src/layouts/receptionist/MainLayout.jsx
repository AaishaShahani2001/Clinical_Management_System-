import { useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import useAuth from '../../hooks/useAuth.js'
import { findReceptionistNavItem } from './navigation.js'
import Navbar from './Navbar.jsx'
import Sidebar from './Sidebar.jsx'

export default function MainLayout() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const current = findReceptionistNavItem(location.pathname)

  function logout() {
    signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex h-dvh overflow-hidden bg-app-background">
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close receptionist menu"
          className="fixed inset-0 z-20 bg-[#0F172A]/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <div
        className={`fixed inset-y-0 left-0 z-30 transition-transform lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <Sidebar
          collapsed={collapsed}
          receptionist={user}
          onCollapse={() => setCollapsed((value) => !value)}
          onNavigate={() => setMobileOpen(false)}
          onLogout={logout}
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar
          title={current?.label ?? 'Front Desk'}
          receptionist={user}
          onMenu={() => setMobileOpen(true)}
          onLogout={logout}
        />
        <main className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
