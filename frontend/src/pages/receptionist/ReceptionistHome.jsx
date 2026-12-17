import { useNavigate } from 'react-router-dom'
import Button from '../../components/common/Button.jsx'
import { useAuth } from '../../context/AuthContext.jsx'

export default function ReceptionistHome() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <section className="max-w-md rounded-xl border border-divider bg-white p-8 text-center">
        <h1 className="text-main-heading font-semibold text-slate-900">Welcome, {user.name}</h1>
        <p className="mt-2 text-body text-muted">The receptionist workspace is not part of this task yet. Your login works – this page is a placeholder.</p>
        <Button className="mt-6" onClick={() => { logout(); navigate('/login') }}>Logout</Button>
      </section>
    </main>
  )
}
