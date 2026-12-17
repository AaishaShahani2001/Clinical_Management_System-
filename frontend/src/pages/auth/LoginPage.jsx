import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, Headset, IdCard, KeyRound, Lock, ShieldCheck, ClipboardCheck, History, Fingerprint } from 'lucide-react'
import Button from '../../components/common/Button.jsx'
import Checkbox from '../../components/common/Checkbox.jsx'
import InputField from '../../components/common/InputField.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { homePathForRole } from '../../services/authService.js'
import AuthLayout, { ErrorBanner, RoleTabs } from './AuthLayout.jsx'

const DEMO = {
  patient: 'patient@gmail.com / Patient@12345',
  doctor: 'dr.perera@gmail.com / Doctor@12345',
  receptionist: 'reception@gmail.com / Reception@123',
}

export default function LoginPage() {
  const { login, user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [role, setRole] = useState('patient')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)

  if (user) return <Navigate to={homePathForRole(user.role)} replace />

  async function handleSubmit(e) {
    e.preventDefault()
    const next = {}
    if (!identifier.trim()) next.identifier = 'Email address or ID is required.'
    if (!password) next.password = 'Password is required.'
    setErrors(next)
    setServerError('')
    if (Object.keys(next).length) return
    setLoading(true)
    try {
      const u = await login({ identifier, password, role, remember })
      const from = location.state?.from
      navigate(from && from.startsWith(`/${u.role === 'doctor' ? 'doctor' : u.role}`) ? from : homePathForRole(u.role), { replace: true })
    } catch (err) {
      setServerError(err.response?.data?.message ?? err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <RoleTabs role={role} onChange={(r) => { setRole(r); setServerError('') }} />
      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-primary">
            <span className="size-1.5 rounded-full bg-primary" /> GATEWAY V4.2 ACTIVE
          </span>
          <h1 className="mt-3 text-main-heading font-semibold text-slate-900">Welcome Back</h1>
          <p className="text-body text-muted">Sign in to access your CuraClinic portal and manage your healthcare or clinical workspace.</p>
        </div>
        <ErrorBanner message={serverError} />
        <InputField
          label="Email Address or ID" required icon={<IdCard />} placeholder="name@curaclinic.org"
          value={identifier} onChange={setIdentifier} error={errors.identifier} autoComplete="username"
        />
        <div className="space-y-1.5">
          <InputField
            label="Password" required type="password" icon={<KeyRound />} placeholder="••••••••"
            value={password} onChange={setPassword} error={errors.password} autoComplete="current-password"
          />
          <div className="text-right">
            <Link to="/forgot-password" className="text-label font-medium text-primary hover:underline">Forgot Password?</Link>
          </div>
        </div>
        <div className="flex items-center justify-between gap-3">
          <Checkbox label="Trust workstation for 30 days" checked={remember} onChange={setRemember} />
          <span className="flex items-center gap-1 text-[11px] text-muted"><Lock size={12} /> 12h auto-reauth</span>
        </div>
        <Button type="submit" loading={loading} loadingText="Signing in..." className="w-full" icon={<ArrowRight />}>
          Sign In
        </Button>
        <p className="border-t border-divider pt-4 text-center text-label text-muted">
          Don&apos;t have an account? <Link to="/register" className="font-medium text-primary hover:underline">Create Account</Link>
        </p>
        <p className="rounded-md bg-primary-light/60 px-3 py-2 text-[12px] text-body-text">
          <strong>Demo login:</strong> {DEMO[role]}
        </p>

        <div className="rounded-lg border border-divider bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="flex items-center gap-2 text-body font-medium text-slate-900"><ShieldCheck size={16} className="text-primary" /> Hospital Network Compliance</span>
            <span className="rounded bg-primary-light px-1.5 py-0.5 text-[10px] font-semibold text-primary">NODE US-EAST-04</span>
          </div>
          <ul className="grid grid-cols-2 gap-y-2 text-[11px] text-muted">
            <li className="flex items-center gap-1.5"><Lock size={12} /> FIPS 140-3 Validated</li>
            <li className="flex items-center gap-1.5"><History size={12} /> Audit Logging Active</li>
            <li className="flex items-center gap-1.5"><ClipboardCheck size={12} /> 2FA Hardware Token Ready</li>
            <li className="flex items-center gap-1.5"><Fingerprint size={12} /> Zero-Trust Endpoint</li>
          </ul>
        </div>
        <p className="flex items-center justify-center gap-1.5 text-label text-muted">
          <Headset size={14} className="text-primary" /> Need clinical workstation provisioning?
          <span className="font-medium text-primary">Contact IT Helpdesk</span>
        </p>
      </form>
    </AuthLayout>
  )
}
