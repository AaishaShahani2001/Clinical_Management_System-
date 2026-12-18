import { Outlet, useNavigate } from 'react-router-dom'
import Button from '../../components/common/Button.jsx'
import useAuth from '../../hooks/useAuth.js'

export default function MainLayout() {
  const { signOut } = useAuth()
  const navigate = useNavigate()

  function logout() {
    signOut()
    navigate('/login', { replace: true })
  }

  return (
    <main className="min-h-svh bg-app-background">
      <div className="flex justify-end px-4 pt-4 sm:px-6">
        <Button variant="secondary" onClick={logout}>
          Log out
        </Button>
      </div>
      <div className="px-4 pb-6 sm:px-6">
        <Outlet />
      </div>
    </main>
  )
}
