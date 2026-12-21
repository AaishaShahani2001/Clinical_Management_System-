import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Headset,
  IdCard,
  Lock,
  Plus,
  Receipt,
  Shield,
  ShieldCheck,
  Stethoscope,
  UserRound,
} from 'lucide-react'
import Button from '../../components/common/Button.jsx'
import Checkbox from '../../components/common/Checkbox.jsx'
import Feedback from '../../components/common/Feedback.jsx'
import InputField from '../../components/common/InputField.jsx'
import { signInPortalWithApi } from '../../features/authentication/portalAuth.js'
import useAuth from '../../hooks/useAuth.js'

const portals = [
  { value: 'patient', label: 'Patient', icon: UserRound },
  { value: 'billing', label: 'Billing Staff', icon: Receipt },
  { value: 'receptionist', label: 'Receptionist', icon: Headset },
  { value: 'doctor', label: 'Doctor', icon: Stethoscope },
]

const initialValues = {
  portal: 'patient',
  identifier: '',
  password: '',
  rememberMe: false,
}

function validateSignIn(values) {
  const errors = {}
  const identifier = values.identifier.trim()

  if (!values.portal) {
    errors.portal = 'Select a portal to continue.'
  }

  if (!identifier) {
    errors.identifier = 'Enter your email address or username.'
  } else if (identifier.includes('@') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier)) {
    errors.identifier = 'Enter a valid email address.'
  } else if (!identifier.includes('@') && identifier.length < 2) {
    errors.identifier = 'Enter at least 2 characters.'
  }

  if (!values.password) {
    errors.password = 'Enter your password.'
  }

  return errors
}

function SignInPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { applySession } = useAuth()
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState({})
  const [authMessage, setAuthMessage] = useState('')
  const [authType, setAuthType] = useState('error')
  const [submitting, setSubmitting] = useState(false)

  function updateField(field, value) {
    setAuthMessage('')
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = validateSignIn(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      setAuthMessage('')
      return
    }

    setSubmitting(true)
    const result = await signInPortalWithApi({
      identifier: values.identifier,
      password: values.password,
      remember: values.rememberMe,
    })
    setSubmitting(false)

    if (!result.ok || !result.redirectTo) {
      setAuthType(result.ok ? 'success' : 'error')
      setAuthMessage(result.message)
      return
    }

    applySession(result.session, values.rememberMe)

    const fromPath = location.state?.from?.pathname
    const target =
      typeof fromPath === 'string' && fromPath.startsWith(result.redirectTo)
        ? `${fromPath}${location.state.from.search || ''}`
        : result.redirectTo

    navigate(target, { replace: true })
  }

  return (
    <main className="h-dvh overflow-hidden bg-app-background">
      <div className="grid h-full min-h-0 lg:grid-cols-2">
        <section className="relative hidden min-h-0 flex-col justify-between overflow-hidden bg-gradient-to-b from-primary via-[#1E40AF] to-[#0B1B3A] px-8 py-8 text-white lg:flex xl:px-12">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex size-11 items-center justify-center rounded-[10px] bg-white/15">
                <Plus aria-hidden="true" className="size-5" strokeWidth={2.4} />
              </span>
              <span>
                <span className="block text-[15px] leading-5 font-semibold">Fuchsius</span>
                <span className="block text-[11px] tracking-[0.14em] text-white/75">CLINICAL SUITE</span>
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[12px] font-medium text-white/90">
              <ShieldCheck aria-hidden="true" className="size-3.5" />
              Clinical Suite
            </span>
          </div>

          <div className="max-w-md pb-6">
            <h1 className="text-4xl leading-tight font-semibold tracking-tight">
              Clinical Intelligence.
              <br />
              Uncompromising Care.
            </h1>
            <p className="mt-4 max-w-sm text-[15px] leading-6 text-white/80">
              The unified system for health records, scheduling, and day-to-day clinical work.
            </p>
          </div>
        </section>

        <section className="flex h-full min-h-0 flex-col overflow-hidden px-5 py-4 sm:px-8 lg:px-12 lg:py-5">
          <Link
            to="/"
            className="inline-flex w-fit items-center gap-2 text-label text-muted transition-colors hover:text-body-text"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Back to Home
          </Link>

          <div className="mx-auto flex min-h-0 w-full max-w-lg flex-1 flex-col justify-center overflow-hidden py-2">
            <div
              role="radiogroup"
              aria-label="Portal"
              aria-describedby={errors.portal ? 'portal-error' : undefined}
              className="flex flex-nowrap justify-center gap-1 rounded-[12px] border border-input-border bg-white p-1"
            >
              {portals.map(({ value, label, icon: Icon }) => {
                const selected = values.portal === value
                const chipClass = `inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] px-3 py-2 text-[13px] leading-5 font-medium transition-colors ${
                  selected
                    ? 'bg-primary text-white'
                    : 'text-body-text hover:bg-table-header'
                }`

                return (
                  <label key={value} className={chipClass}>
                    <input
                      type="radio"
                      name="portal"
                      value={value}
                      checked={selected}
                      className="sr-only"
                      onChange={() => updateField('portal', value)}
                    />
                    <Icon aria-hidden="true" className="size-4 shrink-0" />
                    {label}
                  </label>
                )
              })}
            </div>
            {errors.portal && (
              <p id="portal-error" className="mt-1.5 text-center text-label text-danger">
                {errors.portal}
              </p>
            )}

            <p className="mt-5 w-fit rounded-full bg-primary-light px-3 py-1 text-[11px] font-semibold tracking-[0.12em] text-primary">
              SIGN IN
            </p>
            <h2 className="mt-3 text-main-heading font-semibold tracking-tight text-body-text">
              Welcome Back
            </h2>
            <p className="mt-1.5 max-w-md text-body leading-5 text-muted">
              Sign in to access the clinical management system and manage your healthcare workspace.
            </p>

            <form className="mt-5 flex flex-col gap-3" onSubmit={handleSubmit} noValidate>
              {authMessage && <Feedback type={authType} message={authMessage} />}
              <InputField
                id="identifier"
                name="identifier"
                label="Email Address or Username"
                type="text"
                autoComplete="username"
                placeholder="name@example.com"
                icon={<IdCard />}
                required
                value={values.identifier}
                error={errors.identifier}
                onChange={(value) => updateField('identifier', value)}
              />

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor="password" className="text-[13px] leading-5 font-medium text-body-text">
                    Password
                    <span aria-hidden="true" className="ml-1 text-danger">*</span>
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-[13px] leading-5 font-medium text-primary hover:text-primary-dark"
                  >
                    Forgot Password?
                  </Link>
                </div>
                <InputField
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  icon={<Lock />}
                  required
                  value={values.password}
                  error={errors.password}
                  onChange={(value) => updateField('password', value)}
                />
              </div>

              <Checkbox
                id="rememberMe"
                name="rememberMe"
                checked={values.rememberMe}
                onChange={(checked) => updateField('rememberMe', checked)}
                label="Remember me"
              />

              <Button type="submit" loading={submitting} loadingText="Signing in..." className="mt-1 w-full">
                Sign In
                <ArrowRight aria-hidden="true" className="size-4" />
              </Button>
            </form>

            <div className="mt-4 flex flex-col items-center gap-3">
              <p className="text-center text-label text-muted">
                Don&apos;t have an account?{' '}
                <Link to="/signup" className="font-semibold text-primary hover:text-primary-dark">
                  Create Account
                </Link>
              </p>
              <Link
                to="/admin/login"
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-divider bg-white px-4 py-2 text-[13px] font-medium text-body-text hover:bg-table-header"
              >
                <Shield aria-hidden="true" className="size-4 shrink-0" />
                Admin Login
              </Link>
            </div>
          </div>

          <p className="shrink-0 border-t border-divider pt-3 text-center text-[12px] leading-5 text-muted">
            © {new Date().getFullYear()} Fuchsius. All rights reserved. Secure access is monitored.
          </p>
        </section>
      </div>
    </main>
  )
}

export default SignInPage
