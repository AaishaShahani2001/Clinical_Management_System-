import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ImagePlus, ShieldCheck } from 'lucide-react'
import Button from '../../../components/common/Button.jsx'
import Checkbox from '../../../components/common/Checkbox.jsx'
import InputField from '../../../components/common/InputField.jsx'
import RadioButton from '../../../components/common/RadioButton.jsx'
import Select from '../../../components/common/Select.jsx'
import {
  USER_STATUSES,
  departmentOptions,
  joinUserName,
  roleOptionsFromDirectory,
  splitUserName,
  userStatusOptions,
} from '../../../features/user-management/mockUsers.js'
import { useUserManagement } from '../../../features/user-management/useUserManagement.js'
import { useRoleManagement } from '../RoleManagement/useRoleManagement.js'
import { localPhone, nameError, personName, phoneError } from '../../../utils/fieldRules.js'
import { showToast } from '../../../utils/showToast.jsx'

const provisionStatuses = userStatusOptions.filter((option) => option.value !== USER_STATUSES.PENDING)

function nextLicenseId(userList) {
  const year = new Date().getFullYear()
  const max = userList.reduce((highest, user) => {
    const match = String(user.licenseId || '').match(/(\d+)$/)
    return Math.max(highest, match ? Number(match[1]) : 0)
  }, 0)
  return `EMP-${year}-${String(max + 1).padStart(3, '0')}`
}

function emptyValues(userList) {
  return {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    photo: '',
    licenseId: nextLicenseId(userList),
    department: '',
    designation: '',
    role: '',
    status: USER_STATUSES.ACTIVE,
    sendInvite: true,
  }
}

function valuesFromUser(user) {
  const name = splitUserName(user.name)
  return {
    firstName: name.firstName,
    lastName: name.lastName,
    email: user.email,
    phone: localPhone(user.phone),
    photo: user.photo || '',
    licenseId: user.licenseId || '',
    department: user.department || '',
    designation: user.designation || '',
    role: user.role,
    status: user.status,
    sendInvite: false,
  }
}

function validateUser(values, { emailTaken }) {
  const errors = {}
  const email = values.email.trim()
  const phone = values.phone.trim()

  const firstName = nameError(values.firstName, 'Enter the first name.')
  const lastName = nameError(values.lastName, 'Enter the last name.')
  if (firstName) errors.firstName = firstName
  if (lastName) errors.lastName = lastName

  if (!email) {
    errors.email = 'Enter an email address.'
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Enter a valid email address.'
  } else if (emailTaken) {
    errors.email = 'This email address is already in use.'
  }

  const phoneMessage = phoneError(phone, true)
  if (phoneMessage) errors.phone = phoneMessage

  if (!values.licenseId.trim()) errors.licenseId = 'Enter a license ID.'
  if (!values.department) errors.department = 'Select a department.'
  if (!values.designation.trim()) errors.designation = 'Enter a clinical title.'
  if (!values.role) errors.role = 'Select a role.'
  if (!values.status) errors.status = 'Select an account status.'

  return errors
}

function FormStep({ number, title, description, step, children }) {
  return (
    <section className="border-b border-divider pb-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 gap-3">
          <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-[13px] font-semibold text-white">
            {number}
          </span>
          <div className="min-w-0">
            <h2 className="text-section-heading font-semibold text-body-text">{title}</h2>
            <p className="mt-0.5 max-w-xl text-label leading-5 text-muted">{description}</p>
          </div>
        </div>
        <p className="shrink-0 text-[11px] font-semibold tracking-[0.08em] text-muted">{step}</p>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  )
}

function UserFormFields() {
  const { userId } = useParams()
  const navigate = useNavigate()
  const fileRef = useRef(null)
  const { users, loading: usersLoading, getUser, addUser, updateUser } = useUserManagement()
  const { roles, loading: rolesLoading } = useRoleManagement()
  const existing = userId ? getUser(userId) : null
  const roleOptions = roleOptionsFromDirectory(roles, existing?.role)
  const isEdit = Boolean(userId)
  const [values, setValues] = useState(() => (
    existing ? valuesFromUser(existing) : emptyValues(users)
  ))
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (existing) setValues(valuesFromUser(existing))
  }, [existing])

  function updateField(field, value) {
    let nextValue = value
    if (field === 'firstName' || field === 'lastName') nextValue = personName(value)
    if (field === 'phone') nextValue = localPhone(value)
    setValues((current) => ({ ...current, [field]: nextValue }))
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  function generateLicense() {
    updateField('licenseId', nextLicenseId(users))
  }

  function onPhoto(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const allowed = ['image/jpeg', 'image/png', 'image/webp']
    if (!allowed.includes(file.type)) {
      setErrors((current) => ({ ...current, photo: 'Use a JPG, PNG, or WEBP image.' }))
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors((current) => ({ ...current, photo: 'Photo must be 5MB or smaller.' }))
      return
    }
    const reader = new FileReader()
    reader.onload = () => updateField('photo', String(reader.result || ''))
    reader.readAsDataURL(file)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const emailTaken = users.some((user) => (
      user.id !== existing?.id && user.email.toLowerCase() === values.email.trim().toLowerCase()
    ))
    const nextErrors = validateUser(values, { emailTaken })
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const payload = {
      name: joinUserName(values.firstName, values.lastName),
      email: values.email,
      phone: values.phone,
      role: values.role,
      status: values.status,
      department: values.department,
      designation: values.designation,
      licenseId: values.licenseId,
      photo: values.photo,
    }

    try {
      if (isEdit && existing) {
        await updateUser(existing.id, payload)
        showToast(`${payload.name} was updated.`)
        navigate('/admin/users')
        return
      }

      const created = await addUser(payload)
      showToast(`${created.name} was added to the directory.`)
      navigate('/admin/users')
    } catch (error) {
      showToast(error?.response?.data?.message || 'Unable to save this user.', 'error')
    }
  }

  if ((usersLoading || rolesLoading) && isEdit && !existing) {
    return (
      <section className="rounded-[12px] border border-divider bg-white p-6">
        <p className="text-body text-muted">Loading user...</p>
      </section>
    )
  }

  if (isEdit && !existing) {
    return (
      <section className="rounded-[12px] border border-divider bg-white p-6">
        <h1 className="text-main-heading font-semibold text-body-text">User not found</h1>
        <p className="mt-2 text-body text-muted">This account is no longer in the directory.</p>
        <Link to="/admin/users" className="mt-4 inline-flex text-body font-semibold text-primary">
          Back to Users
        </Link>
      </section>
    )
  }

  const backTo = isEdit ? `/admin/users/${existing.id}` : '/admin/users'
  const statusChoices = values.status === USER_STATUSES.PENDING ? userStatusOptions : provisionStatuses

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-main-heading font-semibold text-body-text">
              {isEdit ? 'Edit User' : 'Add New User'}
            </h1>
            <span className="rounded-full bg-primary-light px-2 py-0.5 text-[11px] font-semibold tracking-[0.08em] text-primary">
              INSTITUTIONAL
            </span>
          </div>
          <p className="mt-1 max-w-2xl text-body leading-6 text-muted">
            {isEdit
              ? 'Update this staff credential, clinical placement, and role.'
              : 'Create a new staff credential, provision clinical privileges, and configure role hierarchy.'}
          </p>
        </div>
        <Button variant="secondary" icon={<ArrowLeft />} onClick={() => navigate(backTo)}>
          Back to Users
        </Button>
      </div>

      <form id="user-form" className="flex flex-col gap-6 rounded-[12px] border border-divider bg-white p-4 sm:p-6" onSubmit={handleSubmit} noValidate>
        <FormStep
          number="1"
          step="STEP 01 / 03"
          title="Personal Information"
          description="Primary identification and communication points for clinic roster identification."
        >
          <div className="rounded-[12px] border border-dashed border-input-border bg-app-background px-4 py-5">
            <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="relative inline-flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-divider bg-white text-primary"
                aria-label="Upload staff photo"
              >
                {values.photo ? (
                  <img src={values.photo} alt="" className="size-full object-cover" />
                ) : (
                  <ImagePlus aria-hidden="true" className="size-5" />
                )}
              </button>
              <div className="text-center sm:text-left">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="text-body font-semibold text-primary hover:text-primary-dark"
                >
                  Upload Staff Photo
                </button>
                <p className="mt-0.5 text-label text-muted">JPG, PNG, or WEBP up to 5MB. 1:1 aspect ratio recommended.</p>
              </div>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={onPhoto}
            />
            {errors.photo && <p className="mt-2 text-label text-danger">{errors.photo}</p>}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InputField
              id="user-first-name"
              label="First name"
              value={values.firstName}
              onChange={(value) => updateField('firstName', value)}
              placeholder="e.g., Dilshan"
              required
              error={errors.firstName}
              autoComplete="given-name"
            />
            <InputField
              id="user-last-name"
              label="Last name"
              value={values.lastName}
              onChange={(value) => updateField('lastName', value)}
              placeholder="e.g., Jayasuriya"
              helperText="Family surname"
              required
              error={errors.lastName}
              autoComplete="family-name"
            />
            <InputField
              id="user-email"
              label="Institutional email address"
              type="email"
              value={values.email}
              onChange={(value) => updateField('email', value)}
              placeholder="e.g., name@fuchsius.com"
              helperText="Official clinic email address for identity and notifications."
              required
              error={errors.email}
              autoComplete="email"
            />
            <InputField
              id="user-phone"
              label="Primary phone number"
              type="tel"
              value={values.phone}
              onChange={(value) => updateField('phone', value)}
              placeholder="07XXXXXXXX"
              inputMode="numeric"
              maxLength={10}
              helperText="10 digits starting with 07. Letters and symbols are not accepted."
              required
              error={errors.phone}
              autoComplete="tel"
            />
          </div>
        </FormStep>

        <FormStep
          number="2"
          step="STEP 02 / 03"
          title="Employment & Clinical Placement"
          description="Departmental affiliation, staffing codes, and occupational designations."
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="relative">
              <button
                type="button"
                onClick={generateLicense}
                className="absolute top-0 right-0 text-[13px] font-medium text-primary hover:text-primary-dark"
              >
                Auto-generate
              </button>
              <InputField
                id="user-license"
                label="Employee / medical license ID"
                value={values.licenseId}
                onChange={(value) => updateField('licenseId', value)}
                helperText="Unique institutional identifier bound to payroll and regulatory audit logs."
                required
                error={errors.licenseId}
              />
            </div>
            <Select
              id="user-department"
              label="Primary department"
              value={values.department}
              onChange={(value) => updateField('department', value)}
              placeholder="Select department"
              options={departmentOptions}
              helperText="Specifies scheduling rosters and triage ward routing."
              required
              error={errors.department}
            />
          </div>
          <div className="mt-4">
            <InputField
              id="user-designation"
              label="Designation / clinical title"
              value={values.designation}
              onChange={(value) => updateField('designation', value)}
              placeholder="e.g., Senior Resident Physician / Registered Critical Care Nurse"
              helperText="Printed on prescription pads, diagnostic consultation sign-offs, and billing documentation."
              required
              error={errors.designation}
            />
          </div>
        </FormStep>

        <FormStep
          number="3"
          step="STEP 03 / 03"
          title="Access Control & System Role"
          description="Define access boundary permissions, authentication status, and automated activation invitations."
        >
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Select
              id="user-role"
              label="Assign role"
              value={values.role}
              onChange={(value) => updateField('role', value)}
              placeholder="Select system authorization level"
              options={roleOptions}
              helperText="This is the same role assignment used in Role Management. The account appears in that role’s assigned staff list."
              required
              error={errors.role}
            />
            <fieldset className="rounded-[12px] border border-divider px-3 py-3">
              <legend className="px-1 text-[13px] leading-5 font-medium text-body-text">
                Account provisioning status
                <span aria-hidden="true" className="ml-1 text-danger">*</span>
              </legend>
              <div className="mt-2 flex flex-wrap gap-4">
                {statusChoices.map((option) => (
                  <RadioButton
                    key={option.value}
                    name="account-status"
                    value={option.value}
                    label={option.label}
                    checked={values.status === option.value}
                    onChange={(value) => updateField('status', value)}
                  />
                ))}
              </div>
              <p className="mt-2 text-label leading-5 text-muted">
                Account is enabled immediately upon creation. Staff can authenticate following password creation.
              </p>
              {errors.status && <p className="mt-1 text-label text-danger">{errors.status}</p>}
            </fieldset>
          </div>

          {!isEdit && (
            <div className="mt-4 rounded-[12px] border border-divider px-3 py-3">
              <Checkbox
                id="send-invite"
                checked={values.sendInvite}
                onChange={(checked) => updateField('sendInvite', checked)}
                label="Send account setup invitation via email"
                description="The user will receive an email containing a secure temporary single-use link to configure their password and set up multi-factor authentication within 48 hours."
              />
            </div>
          )}

          <div className="mt-4 flex gap-3 rounded-[12px] border border-primary/20 bg-primary-light px-4 py-3">
            <ShieldCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
            <div>
              <p className="text-body font-semibold text-body-text">HIPAA & digital health compliance verification</p>
              <p className="mt-1 text-label leading-5 text-primary-dark">
                All access invitations and profile modifications are recorded in the institutional audit log with timestamp, originating administrator IP address, and cryptographic signature.
              </p>
            </div>
          </div>
        </FormStep>

      </form>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-label text-muted">
          Fields flagged with <span className="text-danger">*</span> are strictly mandatory.
        </p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button variant="secondary" onClick={() => navigate(backTo)}>
            Cancel
          </Button>
          <Button type="submit" form="user-form">{isEdit ? 'Save changes' : 'Create User'}</Button>
        </div>
      </div>
    </div>
  )
}

function UserForm() {
  const { userId } = useParams()
  return <UserFormFields key={userId ?? 'new'} />
}

export default UserForm
