import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, IdCard, Lock, Plus, ShieldCheck } from 'lucide-react'
import Button from '../../components/common/Button.jsx'
import Checkbox from '../../components/common/Checkbox.jsx'
import Feedback from '../../components/common/Feedback.jsx'
import InputField from '../../components/common/InputField.jsx'
import { signInAdmin } from '../../features/authentication/adminAuth.js'
import { getAdminReturnPath } from '../../features/authentication/adminSession.js'
import useAuth from '../../hooks/useAuth.js'

const initialValues = {
  identifier: '',
  password: '',
  rememberMe: false,
}

function validate(values) {
  const errors = {}
  if (!values.identifier.trim()) {
    errors.identifier = 'Enter your email address or username.'
  }
  if (!values.password) {
    errors.password = 'Enter your password.'
  }
  return errors
}

function AdminLoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, applySession } = useAuth()
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState({})
  const [authMessage, setAuthMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const destination = getAdminReturnPath(location.state)

  if (user?.role === 'Clinic Administrator') {
    return <Navigate to={destination} replace />
  }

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
    const nextErrors = validate(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      setAuthMessage('')
      return
    }

    setSubmitting(true)
    const result = await signInAdmin({
      identifier: values.identifier,
      password: values.password,
      remember: values.rememberMe,
    })
    setSubmitting(false)

    if (!result.ok) {
      setAuthMessage(result.message)
      return
    }

    applySession(result.session, values.rememberMe)
    navigate(destination, { replace: true })
  }

  return (
    <main className="h-dvh overflow-hidden bg-app-background">
      <div className="grid h-full min-h-0 lg:grid-cols-2">
        <section className="relative hidden min-h-0 flex-col justify-between overflow-hidden bg-gradient-to-b from-primary via-[#1E40AF] to-[#0B1B3A] px-8 py-8 text-white lg:flex xl:px-12">
          <div className="flex items-center gap-3">
            <span className="inline-flex size-11 items-center justify-center rounded-[10px] bg-white/15">
              <Plus aria-hidden="true" className="size-5" strokeWidth={2.4} />
            </span>
            <span>
              <span className="block text-[15px] leading-5 font-semibold">Fuchsius</span>
              <span className="block text-[11px] tracking-[0.14em] text-white/75">ADMIN PORTAL</span>
            </span>
          </div>
          <div className="max-w-md pb-6">
            <h1 className="text-4xl leading-tight font-semibold tracking-tight">
              Clinic administration.
              <br />
              One secure entry.
            </h1>
            <p className="mt-4 max-w-sm text-[15px] leading-6 text-white/80">
              Sign in with an admin account to manage users, clinical operations, and system settings.
            </p>
          </div>
          <p className="inline-flex items-center gap-2 text-[13px] text-white/75">
            <ShieldCheck aria-hidden="true" className="size-4" />
            Development sign-in only. This is not production security.
          </p>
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
            <p className="w-fit rounded-full bg-primary-light px-3 py-1 text-[11px] font-semibold tracking-[0.12em] text-primary">
              ADMIN
            </p>
            <h2 className="mt-3 text-main-heading font-semibold tracking-tight text-body-text">
              Admin Sign In
            </h2>
            <p className="mt-1.5 max-w-md text-body leading-5 text-muted">
              Use the temporary admin account to open the dashboard.
            </p>

            <form className="mt-5 flex flex-col gap-3" onSubmit={handleSubmit} noValidate>
              {authMessage && <Feedback type="error" message={authMessage} />}
              <InputField
                id="admin-identifier"
                name="identifier"
                label="Email Address or Username"
                type="text"
                autoComplete="username"
                placeholder="admin@fuchsius.com"
                icon={<IdCard />}
                required
                value={values.identifier}
                error={errors.identifier}
                onChange={(value) => updateField('identifier', value)}
              />
              <InputField
                id="admin-password"
                name="password"
                label="Password"
                type="password"
                autoComplete="current-password"
                icon={<Lock />}
                required
                value={values.password}
                error={errors.password}
                onChange={(value) => updateField('password', value)}
              />
              <Checkbox
                id="admin-remember"
                name="rememberMe"
                checked={values.rememberMe}
                onChange={(checked) => updateField('rememberMe', checked)}
                label="Remember me"
              />
              <Button type="submit" loading={submitting} loadingText="Signing in..." className="mt-1 w-full">
                Admin Sign In
                <ArrowRight aria-hidden="true" className="size-4" />
              </Button>
            </form>
          </div>
        </section>
      </div>
    </main>
  )
}

export default AdminLoginPage
