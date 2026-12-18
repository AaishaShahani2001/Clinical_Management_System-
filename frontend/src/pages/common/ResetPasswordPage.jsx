import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, Info, KeyRound, Lock, Plus, ShieldCheck } from 'lucide-react'
import Button from '../../components/common/Button.jsx'
import InputField from '../../components/common/InputField.jsx'

const commonPasswords = new Set([
  'password',
  'password1',
  'password123',
  '12345678',
  '123456789',
  'qwerty123',
  'letmein1',
  'welcome1',
  'admin123',
  'changeme',
])

function isSimplePattern(password) {
  const value = password.toLowerCase()
  if (commonPasswords.has(value)) return true
  if (/^(.)\1+$/.test(value)) return true
  return ['abcdefghijklmnopqrstuvwxyz', '0123456789', 'qwertyuiop'].some(
    (sequence) => value.length >= 4 && sequence.includes(value),
  )
}

function passwordChecks(password, confirmPassword) {
  return {
    length: password.length >= 8,
    match: password.length > 0 && password === confirmPassword,
    mix: /[A-Za-z]/.test(password) && /\d/.test(password) && /[^A-Za-z0-9]/.test(password),
    notCommon: password.length > 0 && !isSimplePattern(password),
  }
}

function validateReset(password, confirmPassword) {
  const errors = {}
  const checks = passwordChecks(password, confirmPassword)

  if (!password) {
    errors.password = 'Enter a new password.'
  } else if (!checks.length) {
    errors.password = 'Use at least 8 characters.'
  } else if (!checks.mix) {
    errors.password = 'Include letters, numbers, and at least one symbol.'
  } else if (!checks.notCommon) {
    errors.password = 'Choose a password that is not a common word or simple pattern.'
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Confirm your new password.'
  } else if (password !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.'
  }

  return errors
}

const guidelines = [
  { key: 'length', label: 'At least 8 characters' },
  { key: 'match', label: 'Passwords must match exactly' },
  { key: 'mix', label: 'Include letters, numbers, and at least one symbol' },
  { key: 'notCommon', label: 'Avoid common dictionary words or simple patterns' },
]

function ResetPasswordPage() {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const timer = useRef(null)
  const checks = passwordChecks(password, confirmPassword)
  const strength = [checks.length, checks.mix, checks.notCommon].filter(Boolean).length

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current)
  }, [])

  function updatePassword(value) {
    setPassword(value)
    setErrors((current) => {
      if (!current.password && !current.confirmPassword) return current
      const next = { ...current }
      delete next.password
      delete next.confirmPassword
      return next
    })
  }

  function updateConfirm(value) {
    setConfirmPassword(value)
    setErrors((current) => {
      if (!current.confirmPassword) return current
      const next = { ...current }
      delete next.confirmPassword
      return next
    })
  }

  function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = validateReset(password, confirmPassword)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    timer.current = window.setTimeout(() => {
      setSubmitting(false)
      setConfirmed(true)
    }, 700)
  }

  return (
    <main className="min-h-svh bg-app-background">
      <div className="grid min-h-svh lg:grid-cols-2">
        <section className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-b from-primary via-[#1E40AF] to-[#0B1B3A] px-6 py-8 text-white sm:px-8 lg:px-10 xl:px-12">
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

          <div className="max-w-md py-10 lg:py-0 lg:pb-6">
            <h1 className="text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">
              Clinical Intelligence.
              <br />
              Uncompromising Care.
            </h1>
            <p className="mt-4 max-w-sm text-[15px] leading-6 text-white/80">
              The unified institutional gateway for electronic health records, diagnostic scheduling, and real-time medical workflow automation.
            </p>
          </div>
        </section>

        <section className="flex min-h-svh flex-col px-5 py-4 sm:px-8 lg:px-12 lg:py-5">
          <Link to="/" className="inline-flex w-fit items-center gap-2 text-label text-muted hover:text-body-text">
            <ArrowLeft aria-hidden="true" className="size-4" />
            Back to Portal Home
          </Link>

          <div className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center py-6">
            {confirmed ? (
              <SuccessState />
            ) : (
              <>
                <Link to="/login" className="inline-flex w-fit items-center gap-2 text-label font-medium text-primary hover:text-primary-dark">
                  <ArrowLeft aria-hidden="true" className="size-4" />
                  Back to Sign In
                </Link>

                <div className="mt-6 flex items-center gap-3">
                  <span className="inline-flex size-11 items-center justify-center rounded-full bg-primary-light text-primary">
                    <KeyRound aria-hidden="true" className="size-5" />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold tracking-[0.12em] text-primary uppercase">Credential recovery</p>
                    <p className="text-label text-muted">Step 2 of 2: Reset password</p>
                  </div>
                </div>

                <h2 className="mt-4 text-main-heading font-semibold tracking-tight text-body-text">Reset Password</h2>
                <p className="mt-2 max-w-md text-body leading-6 text-muted">
                  Create a new password for this account. This screen checks the password locally and does not save it.
                </p>

                <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-3">
                      <label htmlFor="new-password" className="text-[13px] leading-5 font-medium text-body-text">
                        New Password
                        <span aria-hidden="true" className="ml-1 text-danger">*</span>
                      </label>
                      <span className="text-[12px] text-muted">Min. 8 characters</span>
                    </div>
                    <InputField
                      id="new-password"
                      name="newPassword"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Enter a new password"
                      icon={<KeyRound />}
                      required
                      value={password}
                      error={errors.password}
                      onChange={updatePassword}
                    />
                    <StrengthMeter strength={strength} />
                  </div>

                  <InputField
                    id="confirm-password"
                    name="confirmPassword"
                    label="Confirm New Password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Re-enter the new password"
                    icon={<Lock />}
                    required
                    value={confirmPassword}
                    error={errors.confirmPassword}
                    success={checks.match && !errors.confirmPassword}
                    onChange={updateConfirm}
                  />

                  <ul className="rounded-[12px] border border-divider bg-white px-3 py-3" aria-label="Password requirements">
                    <li className="px-1 pb-2 text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">
                      Institutional guidelines
                    </li>
                    {guidelines.map((item) => {
                      const met = checks[item.key]
                      return (
                        <li key={item.key} className="flex items-start gap-2 py-1 text-label leading-5 text-body-text">
                          <Check aria-hidden="true" className={`mt-0.5 size-4 shrink-0 ${met ? 'text-success' : 'text-muted'}`} />
                          <span>{item.label}</span>
                        </li>
                      )
                    })}
                  </ul>

                  <Button type="submit" loading={submitting} loadingText="Checking password..." className="w-full">
                    Reset Password
                    <ArrowRight aria-hidden="true" className="size-4" />
                  </Button>
                </form>

                <div className="mt-4 flex gap-3 rounded-[12px] border border-divider bg-white px-3 py-3">
                  <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
                  <p className="text-label leading-5 text-muted">
                    Security notice: this preview does not update the account password and does not record a credential change.
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[12px] text-muted">
                  <span>IT Help Desk: Ext 4099</span>
                  <span>Facility code: CC-WEST-04</span>
                </div>
              </>
            )}
          </div>

          <p className="shrink-0 border-t border-divider pt-3 text-center text-[12px] leading-5 text-muted">
            © {new Date().getFullYear()} Fuchsius. All rights reserved. Secure access is monitored.
          </p>
        </section>
      </div>
    </main>
  )
}

function strengthLabel(strength) {
  if (strength >= 3) return 'Strong password'
  if (strength === 2) return 'Fair password'
  return 'Add more variety'
}

function StrengthMeter({ strength }) {
  const label = strengthLabel(strength)
  return (
    <div className="mt-3 rounded-[12px] border border-divider bg-white px-3 py-2.5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">Security metric</p>
        <p className={`inline-flex items-center gap-1 text-[12px] font-medium ${strength >= 3 ? 'text-success' : 'text-muted'}`}>
          {strength >= 3 && <Check aria-hidden="true" className="size-3.5" />}
          {label}
        </p>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2" aria-hidden="true">
        {[0, 1, 2].map((index) => (
          <span key={index} className={`h-1.5 rounded-full ${index < strength ? 'bg-success' : 'bg-divider'}`} />
        ))}
      </div>
    </div>
  )
}

function SuccessState() {
  return (
    <div>
      <p className="text-[11px] font-semibold tracking-[0.12em] text-primary uppercase">Credential recovery</p>
      <h2 className="mt-3 text-main-heading font-semibold tracking-tight text-body-text">Password check complete</h2>
      <p className="mt-2 text-body leading-6 text-muted">
        This is a simulated confirmation. The password met the checks on this screen and was not saved to an account.
      </p>
      <Link
        to="/login"
        className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-[6px] bg-primary px-4 text-[14px] font-medium text-white hover:bg-[#1D4ED8]"
      >
        Back to Sign In
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </div>
  )
}

export default ResetPasswordPage
