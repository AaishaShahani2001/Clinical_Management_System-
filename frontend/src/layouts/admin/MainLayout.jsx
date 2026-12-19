import { useState } from 'react'
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { getAdminSession, signOutAdmin } from '../../features/authentication/adminSession.js'
import { clearPortalSession } from '../../features/authentication/portalSession.js'
import { UserManagementProvider } from '../../features/user-management/UserManagementProvider.jsx'
import { RoleManagementProvider } from '../../pages/admin/RoleManagement/RoleManagementProvider.jsx'
import { findAdminNavItem } from './navigation.js'
import Navbar from './Navbar.jsx'
import Sidebar from './Sidebar.jsx'

export default function MainLayout({ children }) {
  const session = getAdminSession()
  const navigate = useNavigate()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const current = findAdminNavItem(location.pathname)

  if (!session) {
    return <Navigate to="/admin/login" replace state={{ from: location }} />
  }

  function logout() {
    signOutAdmin()
    clearPortalSession()
    navigate('/admin/login', { replace: true })
  }

  return (
    <UserManagementProvider>
      <RoleManagementProvider>
        <div className="flex h-dvh overflow-hidden bg-app-background">
          {mobileOpen && (
            <button
              type="button"
              aria-label="Close admin menu"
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
              admin={session}
              onCollapse={() => setCollapsed((value) => !value)}
              onNavigate={() => setMobileOpen(false)}
            />
          </div>

          <div className="flex min-w-0 flex-1 flex-col">
            <Navbar
              title={current?.label ?? 'Dashboard'}
              admin={session}
              onMenu={() => setMobileOpen(true)}
              onLogout={logout}
            />
            <main className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
              {children ?? <Outlet />}
            </main>
          </div>
        </div>
      </RoleManagementProvider>
    </UserManagementProvider>
  )
}
