import { useNavigate } from 'react-router-dom'
import Button from '../../components/common/Button.jsx'

function HomePage() {
  const navigate = useNavigate()

  return (
    <main className="flex min-h-svh items-center justify-center bg-surface px-6">
      <section className="w-full max-w-xl text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">
          Clinical Management System
        </h1>
        <p className="mt-3 text-base text-muted">Frontend setup is ready.</p>
        <Button className="mt-6" onClick={() => navigate('/signup')}>
          Sign Up
        </Button>
      </section>
    </main>
  )
}

export default HomePage
