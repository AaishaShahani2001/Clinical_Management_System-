import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { homePathForRole } from '../services/authService.js'

/** Blocks unauthenticated users and users of the wrong role. */
export default function ProtectedRoute({ role }) {
  const { user } = useAuth()
  const location = useLocation()
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (role && user.role !== role) return <Navigate to={homePathForRole(user.role)} replace />
  return <Outlet />
}
