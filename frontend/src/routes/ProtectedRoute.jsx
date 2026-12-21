import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import useAuth from '../hooks/useAuth.js'
import { hasRole } from '../utils/roles.js'

export default function ProtectedRoute({ allowedRoles = [], loginPath = '/login' }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <main className="grid h-dvh place-items-center bg-app-background px-6 text-center">
        <p className="text-body text-muted">Checking your session...</p>
      </main>
    )
  }

  if (!user) {
    return <Navigate to={loginPath} replace state={{ from: location }} />
  }

  if (user.status && user.status !== 'active') {
    return <Navigate to={loginPath} replace state={{ from: location }} />
  }

  if (!hasRole(user, allowedRoles)) {
    return (
      <main className="grid h-dvh place-items-center bg-app-background px-6 text-center">
        <section>
          <h1 className="text-main-heading font-semibold text-body-text">Access denied</h1>
          <p className="mt-2 text-body text-muted">Your role cannot open this area.</p>
          <Link to="/" className="mt-4 inline-block text-body font-semibold text-primary">
            Back to Home
          </Link>
        </section>
      </main>
    )
  }

  return <Outlet />
}
