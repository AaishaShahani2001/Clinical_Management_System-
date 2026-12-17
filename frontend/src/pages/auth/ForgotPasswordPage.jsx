import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, AtSign, CheckCircle2, Headset, Info, KeyRound, MailCheck, Mail } from 'lucide-react'
import Button from '../../components/common/Button.jsx'
import InputField from '../../components/common/InputField.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import AuthLayout, { ErrorBanner } from './AuthLayout.jsx'

export default function ForgotPasswordPage() {
  const { forgotPassword } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError('Enter a valid institutional email address.')
    setLoading(true)
    try {
      await forgotPassword({ email })
      setSent(true)
    } catch (err) {
      setError(err.response?.data?.message ?? err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <Link to="/login" className="mb-6 inline-flex items-center gap-2 text-label font-medium text-primary hover:underline">
        <ArrowLeft size={14} /> Back to Sign In
      </Link>
      <div className="mb-5 flex items-center gap-3">
        <span className="flex size-12 items-center justify-center rounded-full bg-primary-light text-primary">
          {sent ? <MailCheck size={20} /> : <Mail size={20} />}
        </span>
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-primary">CREDENTIAL RECOVERY</p>
          <p className="text-[11px] text-muted">Step {sent ? 2 : 1} of 2: {sent ? 'Check your inbox' : 'Identity Verification'}</p>
        </div>
      </div>

      {sent ? (
        <div className="space-y-4">
          <h1 className="text-main-heading font-semibold text-slate-900">Reset Link Sent</h1>
          <p className="flex items-start gap-2 rounded-md bg-[#DCFCE7] px-3 py-3 text-body text-success-strong">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            If an account exists for <strong>{email}</strong>, a reset link has been dispatched. It stays active for 15 minutes.
          </p>
          <Button className="w-full" icon={<KeyRound />} onClick={() => navigate(`/reset-password?email=${encodeURIComponent(email)}&token=demo`)}>
            Open reset link (demo)
          </Button>
          <Button variant="secondary" className="w-full" onClick={() => setSent(false)}>Use a different email</Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <h1 className="text-main-heading font-semibold text-slate-900">Forgot Password?</h1>
          <p className="text-body text-muted">
            Enter the institutional email address associated with your medical staff or administrative account, and we will dispatch a cryptographic reset link.
          </p>
          <ErrorBanner message={error} />
          <InputField
            label="Institutional Email Address" required type="email" icon={<AtSign />} placeholder="name@curaclinic.org"
            value={email} onChange={setEmail} helperText="Must end in @curaclinic.org or partner institutional domain."
          />
          <p className="flex items-start gap-2 rounded-md bg-primary-light/70 px-3 py-2 text-[11px] text-body-text">
            <Info size={14} className="mt-0.5 shrink-0 text-primary" />
            For security audits, reset tokens remain active for precisely 15 minutes and can only be accessed from clinic-authorized IP ranges or MDM devices.
          </p>
          <Button type="submit" loading={loading} loadingText="Sending..." className="w-full" icon={<ArrowRight />}>
            Send Password Reset Link
          </Button>
          <div className="rounded-lg border border-divider bg-white p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-body font-medium text-slate-900"><Headset size={16} className="text-primary" /> Need immediate clearance?</span>
              <span className="rounded bg-primary-light px-1.5 py-0.5 text-[10px] font-semibold text-primary">Ext 4400</span>
            </div>
            <p className="mt-2 text-label text-muted">
              Locked out during an urgent clinical shift? Reach out directly to your departmental IT supervisor or the <span className="text-primary">Clinical IT Rapid Response Desk</span>.
            </p>
          </div>
        </form>
      )}
    </AuthLayout>
  )
}
