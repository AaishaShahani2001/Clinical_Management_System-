import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Circle, KeyRound, Lock, RotateCcw, ShieldAlert } from 'lucide-react'
import Button from '../../components/common/Button.jsx'
import InputField from '../../components/common/InputField.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { homePathForRole } from '../../services/authService.js'
import AuthLayout, { ErrorBanner } from './AuthLayout.jsx'

const COMMON = ['password', 'qwerty', '123456', 'letmein', 'admin', 'welcome', 'clinic']

function evaluate(pw, confirm) {
  const rules = [
    { label: 'At least 12 characters', ok: pw.length >= 12 },
    { label: 'Passwords must match exactly', ok: pw.length > 0 && pw === confirm },
    { label: 'Include letters, numbers, and at least one symbol', ok: /[A-Za-z]/.test(pw) && /\d/.test(pw) && /[^A-Za-z0-9]/.test(pw) },
    { label: 'Avoid common dictionary words or simple patterns', ok: pw.length > 0 && !COMMON.some((w) => pw.toLowerCase().includes(w)) },
  ]
  const score = [pw.length >= 12, /[a-z]/.test(pw) && /[A-Z]/.test(pw), /\d/.test(pw), /[^A-Za-z0-9]/.test(pw)].filter(Boolean).length
  return { rules, score }
}

export default function ResetPasswordPage() {
  const { resetPassword } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const email = params.get('email') ?? ''
  const token = params.get('token') ?? ''
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const { rules, score } = useMemo(() => evaluate(password, confirm), [password, confirm])
  const allOk = rules.every((r) => r.ok)
  const strength = ['', 'Weak', 'Fair', 'Good', 'Strong Password'][score]
  const strengthColor = score >= 4 ? 'text-success' : score === 3 ? 'text-success' : score === 2 ? 'text-warning' : 'text-danger'

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!allOk) return setError('Please satisfy every institutional guideline before continuing.')
    setLoading(true)
    try {
      const u = await resetPassword({ email, token, password })
      navigate(homePathForRole(u.role), { replace: true })
    } catch (err) {
      setError(err.response?.data?.message ?? err.message)
    } finally {
      setLoading(false)
    }
  }

  if (!email || !token) {
    return (
      <AuthLayout backTo="/login" backLabel="Back to Sign In">
        <div className="space-y-4 text-center">
          <ShieldAlert className="mx-auto text-danger" size={36} />
          <h1 className="text-main-heading font-semibold text-slate-900">Invalid reset link</h1>
          <p className="text-body text-muted">This password reset link is missing details or has expired.</p>
          <Link to="/forgot-password"><Button className="w-full">Request a new link</Button></Link>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <span className="flex size-12 items-center justify-center rounded-full bg-primary-light text-primary"><RotateCcw size={20} /></span>
        <div>
          <h1 className="text-main-heading font-semibold text-slate-900">Reset Password</h1>
          <p className="text-body text-muted">Create a new, resilient password to safeguard clinical health records.</p>
        </div>
        <ErrorBanner message={error} />
        <div className="relative">
          <InputField label="New Password" required type="password" icon={<KeyRound />} value={password} onChange={setPassword} autoComplete="new-password" />
          <span className="absolute top-0 right-0 text-[11px] text-muted">Min. 12 characters</span>
        </div>
        <div className="rounded-lg border border-divider bg-white p-3">
          <div className="mb-2 flex items-center justify-between text-[10px] font-semibold tracking-wider">
            <span className="text-muted">SECURITY METRIC</span>
            {score > 0 && <span className={`flex items-center gap-1 ${strengthColor}`}><CheckCircle2 size={12} /> {strength}</span>}
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {[1, 2, 3, 4].map((i) => (
              <span key={i} className={`h-1.5 rounded-full ${i <= score ? (score <= 1 ? 'bg-danger' : score === 2 ? 'bg-warning' : 'bg-success') : 'bg-divider'}`} />
            ))}
          </div>
        </div>
        <InputField label="Confirm New Password" required type="password" icon={<Lock />} value={confirm} onChange={setConfirm} autoComplete="new-password" />
        <div className="rounded-lg border border-divider bg-white p-4">
          <p className="mb-2 text-[10px] font-semibold tracking-wider text-muted">INSTITUTIONAL GUIDELINES</p>
          <ul className="space-y-1.5 text-label text-body-text">
            {rules.map((r) => (
              <li key={r.label} className="flex items-center gap-2">
                {r.ok ? <CheckCircle2 size={14} className="text-success" /> : <Circle size={14} className="text-input-border" />} {r.label}
              </li>
            ))}
          </ul>
        </div>
        <Button type="submit" loading={loading} loadingText="Updating..." disabled={!allOk} className="w-full" icon={<ArrowRight />}>
          Reset Password &amp; Sign In
        </Button>
        <p className="flex items-start gap-2 rounded-md bg-primary-light/70 px-3 py-2 text-[11px] text-body-text">
          <ShieldAlert size={14} className="mt-0.5 shrink-0 text-primary" />
          Security Audit Notice: All credential adjustments are permanently recorded in the central compliance ledger alongside IP signature &amp; time verification.
        </p>
        <div className="flex justify-between text-[11px] text-muted">
          <span>IT Help Desk: Ext 4099</span><span>Facility Code: CC-WEST-04</span>
        </div>
      </form>
    </AuthLayout>
  )
}
