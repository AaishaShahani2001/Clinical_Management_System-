import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ArrowRight, Lock, Mail, Phone, User } from 'lucide-react'
import Button from '../../components/common/Button.jsx'
import Checkbox from '../../components/common/Checkbox.jsx'
import InputField from '../../components/common/InputField.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { homePathForRole } from '../../services/authService.js'
import AuthLayout, { ErrorBanner, RoleTabs } from './AuthLayout.jsx'

export default function RegisterPage() {
  const { register, user } = useAuth()
  const navigate = useNavigate()
  const [role, setRole] = useState('patient')
  const [form, setForm] = useState({ name: '', email: '', contact: '', password: '', confirm: '' })
  const [agree, setAgree] = useState(false)
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)

  if (user) return <Navigate to={homePathForRole(user.role)} replace />
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }))

  function validate() {
    const e = {}
    if (!form.name.trim()) e.name = 'Full name is required.'
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Enter a valid email address.'
    if (!form.contact.trim()) e.contact = role === 'patient' ? 'Phone number is required.' : 'Employee / license ID is required.'
    if (form.password.length < 8) e.password = 'Use at least 8 characters.'
    if (form.confirm !== form.password) e.confirm = 'Passwords do not match.'
    if (!agree) e.agree = 'You must accept the terms to continue.'
    return e
  }

  async function handleSubmit(ev) {
    ev.preventDefault()
    const e = validate()
    setErrors(e)
    setServerError('')
    if (Object.keys(e).length) return
    setLoading(true)
    try {
      const u = await register({ ...form, role })
      navigate(homePathForRole(u.role), { replace: true })
    } catch (err) {
      setServerError(err.response?.data?.message ?? err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-primary">
            <span className="size-1.5 rounded-full bg-primary" /> PORTAL REGISTRATION
          </span>
          <h1 className="mt-3 text-main-heading font-semibold text-slate-900">Create Your Account</h1>
          <p className="text-body text-muted">Register to access the CuraClinic portal and manage your healthcare or clinical workspace.</p>
        </div>
        <RoleTabs role={role} onChange={setRole} />
        <ErrorBanner message={serverError} />
        <InputField label="Full Name" required icon={<User />} placeholder="Dr. Elena Rostova" value={form.name} onChange={set('name')} error={errors.name} />
        <InputField label="Email Address" required type="email" icon={<Mail />} placeholder="name@curaclinic.org" value={form.email} onChange={set('email')} error={errors.email} />
        <InputField
          label={role === 'patient' ? 'Phone Number' : 'Employee / License ID'} required icon={<Phone />}
          placeholder={role === 'patient' ? '+94 77 123 4567' : 'MED-4092'} value={form.contact} onChange={set('contact')} error={errors.contact}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <InputField label="Password" required type="password" icon={<Lock />} placeholder="••••••••" value={form.password} onChange={set('password')} error={errors.password} autoComplete="new-password" />
          <InputField label="Confirm Password" required type="password" icon={<Lock />} placeholder="••••••••" value={form.confirm} onChange={set('confirm')} error={errors.confirm} autoComplete="new-password" />
        </div>
        <Checkbox
          checked={agree} onChange={setAgree} error={errors.agree}
          label={<span className="text-label font-normal">I agree to the <span className="font-medium text-primary">Terms of Service</span> and <span className="font-medium text-primary">HIPAA Privacy Policy</span></span>}
        />
        <Button type="submit" loading={loading} loadingText="Creating account..." className="w-full" icon={<ArrowRight />}>
          Create Account
        </Button>
        <p className="border-t border-divider pt-4 text-center text-label text-muted">
          Already have an account? <Link to="/login" className="font-medium text-primary hover:underline">Sign In</Link>
        </p>
      </form>
    </AuthLayout>
  )
}
