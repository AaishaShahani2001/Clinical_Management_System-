import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, Info, Mail, Plus, ShieldCheck } from 'lucide-react'
import Button from '../../components/common/Button.jsx'
import InputField from '../../components/common/InputField.jsx'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateEmail(email) {
  const value = email.trim()
  if (!value) return 'Enter your institutional email address.'
  if (!emailPattern.test(value)) return 'Enter a valid email address.'
  return ''
}

function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [confirmation, setConfirmation] = useState(null)
  const timer = useRef(null)

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current)
  }, [])

  const trimmed = email.trim()
  const formatValid = emailPattern.test(trimmed)
  const clinicDomain = formatValid && trimmed.toLowerCase().endsWith('@fuchsius.com')

  function showConfirmation(address, preview) {
    setConfirmation({ email: address, preview })
  }

  function handleSubmit(event) {
    event.preventDefault()
    const message = validateEmail(email)
    setError(message)
    if (message) return

    setSubmitting(true)
    timer.current = window.setTimeout(() => {
      setSubmitting(false)
      showConfirmation(trimmed, false)
    }, 700)
  }

  function previewConfirmation() {
    const message = validateEmail(email)
    if (message && !trimmed) {
      showConfirmation('name@fuchsius.com', true)
      return
    }
    if (message) {
      setError(message)
      return
    }
    showConfirmation(trimmed, true)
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
            {confirmation ? (
              <ConfirmationState
                email={confirmation.email}
                preview={confirmation.preview}
                onReset={() => setConfirmation(null)}
              />
            ) : (
              <>
                <Link to="/login" className="inline-flex w-fit items-center gap-2 text-label font-medium text-primary hover:text-primary-dark">
                  <ArrowLeft aria-hidden="true" className="size-4" />
                  Back to Sign In
                </Link>

                <div className="mt-6 flex items-center gap-3">
                  <span className="inline-flex size-11 items-center justify-center rounded-full bg-primary-light text-primary">
                    <Mail aria-hidden="true" className="size-5" />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold tracking-[0.12em] text-primary uppercase">Credential recovery</p>
                    <p className="text-label text-muted">Step 1 of 2: Identity verification</p>
                  </div>
                </div>

                <h2 className="mt-4 text-main-heading font-semibold tracking-tight text-body-text">Forgot Password?</h2>
                <p className="mt-2 max-w-md text-body leading-6 text-muted">
                  Enter the institutional email address on your staff or administrative account. This screen only previews the recovery step and does not send a reset link.
                </p>

                <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
                  <InputField
                    id="recovery-email"
                    name="email"
                    label="Institutional email address"
                    type="email"
                    autoComplete="email"
                    placeholder="name@fuchsius.com"
                    icon={<Mail />}
                    required
                    value={email}
                    error={error}
                    success={formatValid && !error}
                    helperText={clinicDomain ? 'Recognized clinic domain.' : 'Staff addresses use @fuchsius.com. A valid email format is enough to preview this step.'}
                    onChange={(value) => {
                      setEmail(value)
                      if (error) setError('')
                    }}
                  />

                  <div className="flex gap-3 rounded-[12px] border border-divider bg-app-background px-3 py-3">
                    <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
                    <p className="text-label leading-5 text-muted">
                      No reset token is created here. In the finished recovery flow, a link would stay available for 15 minutes.
                    </p>
                  </div>

                  <Button type="submit" loading={submitting} loadingText="Preparing preview..." className="w-full">
                    Send Password Reset Link
                    <ArrowRight aria-hidden="true" className="size-4" />
                  </Button>
                </form>

                <section className="mt-4 rounded-[12px] border border-divider bg-white p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-body font-semibold text-body-text">Need immediate clearance?</p>
                    <span className="rounded-full bg-table-header px-2 py-0.5 text-[11px] font-semibold text-muted">EXT 4400</span>
                  </div>
                  <p className="mt-2 text-label leading-5 text-muted">
                    Locked out during an urgent clinical shift? Reach out directly to your departmental IT supervisor or the Clinical IT Rapid Response Desk.
                  </p>
                </section>

                <button
                  type="button"
                  onClick={previewConfirmation}
                  className="mx-auto mt-4 inline-flex items-center gap-2 text-label font-medium text-muted hover:text-body-text"
                >
                  <Check aria-hidden="true" className="size-3.5" />
                  Preview confirmation state
                </button>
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

function ConfirmationState({ email, preview, onReset }) {
  return (
    <div>
      <div className="flex items-center gap-3">
        <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-light text-primary">
          <Check aria-hidden="true" className="size-5" />
        </span>
        <div>
          <p className="text-[11px] font-semibold tracking-[0.12em] text-primary uppercase">Credential recovery</p>
          <p className="text-label text-muted">Step 1 of 2: Identity verification</p>
        </div>
      </div>

      <h2 className="mt-4 text-main-heading font-semibold tracking-tight text-body-text">
        {preview ? 'Confirmation preview' : 'Recovery request noted'}
      </h2>
      <p className="mt-2 text-body leading-6 text-muted">
        {preview
          ? 'This is a preview only. No reset email was sent.'
          : 'This is a simulated confirmation. No email was sent and no reset token was created.'}
      </p>

      <div className="mt-4 rounded-[12px] border border-divider bg-white px-4 py-3">
        <p className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">Institutional email</p>
        <p className="mt-1 text-body font-medium break-all text-body-text">{email}</p>
      </div>

      <div className="mt-5 flex flex-col gap-2">
        <Link
          to="/reset-password"
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[6px] bg-primary px-4 text-[14px] font-medium whitespace-nowrap text-white hover:bg-[#1D4ED8]"
        >
          Continue to reset password
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Link
            to="/login"
            className="inline-flex h-10 items-center justify-center rounded-[6px] border border-divider bg-white px-4 text-[14px] font-medium whitespace-nowrap text-body-text hover:bg-table-header"
          >
            Back to Sign In
          </Link>
          <Button variant="secondary" className="w-full" onClick={onReset}>
            Use a different email
          </Button>
        </div>
      </div>
    </div>
  )
}

export default ForgotPasswordPage
