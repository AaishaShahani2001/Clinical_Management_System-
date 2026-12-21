import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Lock,
  Mail,
  Phone,
  Plus,
  ShieldCheck,
  User,
} from 'lucide-react'
import Button from '../../components/common/Button.jsx'
import Checkbox from '../../components/common/Checkbox.jsx'
import Feedback from '../../components/common/Feedback.jsx'
import InputField from '../../components/common/InputField.jsx'
import { signUpWithApi } from '../../features/authentication/portalAuth.js'

const initialValues = {
  fullName: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
  acceptedTerms: false,
}

function validateSignUp(values) {
  const errors = {}
  const fullName = values.fullName.trim()
  const email = values.email.trim()
  const phone = values.phone.trim()

  if (!fullName) {
    errors.fullName = 'Enter your full name.'
  } else if (fullName.length < 2) {
    errors.fullName = 'Enter at least 2 characters.'
  }

  if (!email) {
    errors.email = 'Enter your email address.'
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Enter a valid email address.'
  }

  if (phone) {
    const digits = phone.replace(/\D/g, '')
    if (digits.length < 7 || digits.length > 15) {
      errors.phone = 'Enter a valid phone number.'
    }
  }

  if (!values.password) {
    errors.password = 'Create a password.'
  } else if (values.password.length < 8) {
    errors.password = 'Use at least 8 characters.'
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = 'Confirm your password.'
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Passwords do not match.'
  }

  if (!values.acceptedTerms) {
    errors.acceptedTerms = 'Accept the Terms and Conditions to continue.'
  }

  return errors
}

function SignUpPage() {
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [feedbackType, setFeedbackType] = useState('error')
  const [registered, setRegistered] = useState(false)
  const [patientAccount, setPatientAccount] = useState(false)

  function updateField(field, value) {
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
    const nextErrors = validateSignUp(values)
    setErrors(nextErrors)
    setFeedback('')
    if (Object.keys(nextErrors).length > 0 || submitting) return

    setSubmitting(true)
    const result = await signUpWithApi({
      fullName: values.fullName.trim(),
      email: values.email.trim(),
      phone: values.phone.trim(),
      password: values.password,
      confirmPassword: values.confirmPassword,
    })
    setSubmitting(false)

    if (!result.ok) {
      const fieldErrors = {}
      result.errors.forEach((error) => {
        if (error?.field && error?.message) fieldErrors[error.field] = error.message
      })
      if (Object.keys(fieldErrors).length > 0) {
        setErrors((current) => ({ ...current, ...fieldErrors }))
      }
      setFeedbackType('error')
      setFeedback(result.message)
      return
    }

    setRegistered(true)
    setPatientAccount(result.user?.roleKey === 'patient')
    setFeedbackType('success')
    setFeedback(result.message)
    setValues(initialValues)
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
          <p className="w-fit rounded-full bg-primary-light px-3 py-1 text-[11px] font-semibold tracking-[0.12em] text-primary">
            REGISTRATION
          </p>
          <h2 className="mt-3 text-main-heading font-semibold tracking-tight text-body-text">
            Create Your Account
          </h2>
          <p className="mt-1.5 max-w-md text-body leading-5 text-muted">
            Register to access the clinical management system and manage your healthcare workspace.
          </p>

          <form className="mt-4 flex flex-col gap-3" onSubmit={handleSubmit} noValidate>
            {feedback && <Feedback type={feedbackType} message={feedback} />}
            {registered && (
              <p className="text-label leading-5 text-muted">
                {patientAccount
                  ? 'You can sign in to the Patient Portal with this email and password.'
                  : 'You can sign in after an administrator assigns your role and activates the account.'}
              </p>
            )}
            <InputField
              id="fullName"
              name="fullName"
              label="Full Name"
              type="text"
              autoComplete="name"
              placeholder="Jane Adeyemi"
              icon={<User />}
              required
              value={values.fullName}
              error={errors.fullName}
              onChange={(value) => updateField('fullName', value)}
            />
            <InputField
              id="email"
              name="email"
              label="Email Address"
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              icon={<Mail />}
              required
              value={values.email}
              error={errors.email}
              onChange={(value) => updateField('email', value)}
            />
            <InputField
              id="phone"
              name="phone"
              label="Phone Number"
              type="tel"
              autoComplete="tel"
              placeholder="+1 (555) 000-0000"
              icon={<Phone />}
              value={values.phone}
              error={errors.phone}
              onChange={(value) => updateField('phone', value)}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <InputField
                id="password"
                name="password"
                label="Password"
                type="password"
                autoComplete="new-password"
                icon={<Lock />}
                required
                value={values.password}
                error={errors.password}
                onChange={(value) => updateField('password', value)}
              />
              <InputField
                id="confirmPassword"
                name="confirmPassword"
                label="Confirm Password"
                type="password"
                autoComplete="new-password"
                icon={<ShieldCheck />}
                required
                value={values.confirmPassword}
                error={errors.confirmPassword}
                onChange={(value) => updateField('confirmPassword', value)}
              />
            </div>

            <Checkbox
              id="acceptedTerms"
              name="acceptedTerms"
              checked={values.acceptedTerms}
              error={errors.acceptedTerms}
              onChange={(checked) => updateField('acceptedTerms', checked)}
              label={
                <span className="font-normal">
                  I agree to the{' '}
                  <a
                    href="#terms"
                    className="font-medium text-primary hover:text-primary-dark"
                    onClick={(event) => {
                      event.preventDefault()
                      event.stopPropagation()
                    }}
                  >
                    Terms and Conditions
                  </a>
                </span>
              }
            />

            <Button type="submit" loading={submitting} loadingText="Creating account..." className="mt-1 w-full">
              Create Account
              <ArrowRight aria-hidden="true" className="size-4" />
            </Button>
          </form>

          <p className="mt-3 shrink-0 text-center text-label text-muted">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-primary hover:text-primary-dark">
              Sign In
            </Link>
          </p>
        </div>

        <p className="shrink-0 border-t border-divider pt-3 text-center text-[12px] leading-5 text-muted">
          © {new Date().getFullYear()} Fuchsius. All rights reserved. Secure access is monitored.
        </p>
      </section>
      </div>
    </main>
  )
}

export default SignUpPage
