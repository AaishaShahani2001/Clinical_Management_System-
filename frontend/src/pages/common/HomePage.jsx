import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import Button from '../../components/common/Button.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { homePathForRole } from '../../services/authService.js'

function HomePage() {
  const { user } = useAuth()
  return (
    <main className="flex min-h-svh items-center justify-center bg-app-background px-6">
      <section className="w-full max-w-xl text-center">
        <span className="mx-auto mb-4 flex size-14 items-center justify-center rounded-xl bg-primary text-white"><Plus size={28} strokeWidth={3} /></span>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">CuraClinic Portal</h1>
        <p className="mt-3 text-base text-muted">Clinical Intelligence. Uncompromising Care.</p>
        <div className="mt-8 flex justify-center gap-3">
          {user ? (
            <Link to={homePathForRole(user.role)}><Button>Go to my dashboard</Button></Link>
          ) : (
            <>
              <Link to="/login"><Button>Sign In</Button></Link>
              <Link to="/register"><Button variant="secondary">Create Account</Button></Link>
            </>
          )}
        </div>
      </section>
    </main>
  )
}

export default HomePage
