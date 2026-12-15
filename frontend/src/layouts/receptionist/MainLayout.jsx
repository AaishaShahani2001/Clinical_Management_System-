import { Outlet, useNavigate } from 'react-router-dom'
import Button from '../../components/common/Button.jsx'
import useAuth from '../../hooks/useAuth.js'

export default function MainLayout() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  function logout() {
    signOut()
    navigate('/login', { replace: true })
  }

  return (
    <main className="min-h-svh bg-app-background p-4 sm:p-6">
      <section className="rounded-[12px] border border-divider bg-white p-6">
        <p className="text-[11px] font-semibold tracking-[0.12em] text-primary uppercase">
          Receptionist Portal
        </p>
        <h1 className="mt-2 text-main-heading font-semibold text-body-text">
          {user?.name ? `Welcome, ${user.name}` : 'Welcome'}
        </h1>
        <p className="mt-2 max-w-2xl text-body leading-6 text-muted">
          Welcome to the Receptionist Portal. Manage your daily reception activities.
        </p>
        <Button variant="secondary" className="mt-4" onClick={logout}>
          Log out
        </Button>
      </section>
      <Outlet />
    </main>
  )
}
