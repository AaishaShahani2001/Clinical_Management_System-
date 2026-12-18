/* Doctor Management (add and edit) — Oshani
   Add:  /admin/staff/new
   Edit: /admin/staff/DOC-0001/edit */

import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Button from '../../../components/common/Button.jsx'
import EmptyState from '../../../components/common/EmptyState.jsx'
import InputField from '../../../components/common/InputField.jsx'
import Select from '../../../components/common/Select.jsx'
import StatusBadge from '../../../components/common/StatusBadge.jsx'
import Textarea from '../../../components/common/Textarea.jsx'
import ClinicPage from '../../../components/project-specific/ClinicPage.jsx'
import Icon from '../../../components/project-specific/Icon.jsx'
import LinkButton from '../../../components/project-specific/LinkButton.jsx'
import { DOCTOR_BADGE, loadData, nextId, saveData } from '../../../features/other-modules/clinicData.js'
import useUnsavedChanges from '../../../hooks/useUnsavedChanges.js'
import { initials } from '../../../utils/format.js'
import { showToast } from '../../../utils/showToast.jsx'

/* ---------- Validation ---------- */
function makeRules(doctors, ownId) {
  const isTaken = (field, value) =>
    doctors.some((d) => d.id !== ownId && String(d[field]).toLowerCase() === String(value).toLowerCase())
  return {
    fullName: (v) => {
      if (!v) return 'Full name is required'
      if (v.length < 3) return 'Name must be at least 3 characters'
      if (!/^[A-Za-z .'-]+$/.test(v)) return 'Use letters, spaces, dots and hyphens only'
      return ''
    },
    gender: (v) => (v ? '' : 'Please select a gender'),
    nic: (v) => {
      if (!v) return 'NIC number is required'
      if (!/^(\d{9}[VvXx]|\d{12})$/.test(v)) return 'Enter a valid NIC (e.g. 197812345678 or 781234567V)'
      if (isTaken('nic', v.toUpperCase())) return 'Another doctor already has this NIC'
      return ''
    },
    specialization: (v) => (v ? '' : 'Please select a specialization'),
    slmcNo: (v) => {
      if (!v) return 'SLMC registration number is required'
      if (!/^\d{4,6}$/.test(v)) return 'Must be 4–6 digits'
      if (isTaken('slmcNo', v)) return 'Another doctor already has this SLMC number'
      return ''
    },
    qualification: (v) => (v.length >= 2 ? '' : 'Qualifications are required'),
    experience: (v) => {
      if (v === '') return 'Years of experience is required'
      const n = Number(v)
      if (!Number.isInteger(n) || n < 0 || n > 60) return 'Enter a whole number from 0 to 60'
      return ''
    },
    fee: (v) => {
      if (v === '') return 'Consultation fee is required'
      const n = Number(v)
      if (Number.isNaN(n) || n < 500 || n > 50000) return 'Enter an amount from LKR 500 to 50,000'
      return ''
    },
    phone: (v) => {
      if (!v) return 'Phone number is required'
      if (!/^07\d{8}$/.test(v)) return 'Use the format 07XXXXXXXX'
      return ''
    },
    email: (v) => {
      if (!v) return 'Email address is required'
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'Enter a valid email address'
      if (isTaken('email', v.toLowerCase())) return 'Another doctor already uses this email'
      return ''
    },
  }
}

const STATUS_OPTIONS = [
  ['Active', 'Available for appointments'],
  ['On Leave', 'Temporarily unavailable'],
  ['Inactive', 'No longer practising here'],
]

/* A new form for each doctor (so going from Edit to Add starts with an empty form). */
export default function DoctorForm() {
  const { doctorId } = useParams()
  return <DoctorFormPage key={doctorId || 'new'} editId={doctorId} />
}

function DoctorFormPage({ editId }) {
  const navigate = useNavigate()
  const [doctors] = useState(() => loadData('doctors'))
  const [specializations] = useState(() => loadData('specializations'))
  const editing = editId ? doctors.find((d) => d.id === editId) : null
  const isEdit = Boolean(editId)

  const [initial] = useState(() => {
    const empty = {
      id: nextId(doctors, 'DOC-', 4),
      title: 'Dr.',
      fullName: '',
      gender: '',
      nic: '',
      specialization: '',
      qualification: '',
      slmcNo: '',
      experience: '',
      fee: '',
      room: '',
      phone: '',
      email: '',
      address: '',
      bio: '',
      status: 'Active',
      photo: '',
    }
    if (!editing) return empty
    const filled = { ...empty, ...editing }
    // Inputs need strings
    return { ...filled, experience: String(filled.experience ?? ''), fee: String(filled.fee ?? '') }
  })

  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState({})
  const [dirty, setDirty] = useState(false)
  const [photoError, setPhotoError] = useState('')
  const rules = makeRules(doctors, initial.id)

  useUnsavedChanges(dirty)

  const leavePage = () => {
    if (dirty && !window.confirm('You have unsaved changes. Leave this page?')) return
    navigate('/admin/staff')
  }

  const frame = {
    scope: 'page-doctor-form',
    crumbs: [{ label: 'Doctors', to: '/admin/staff' }, { label: isEdit ? 'Edit Doctor' : 'Add Doctor' }],
    actions: (
      <Button variant="secondary" icon={<Icon name="arrowLeft" />} onClick={leavePage}>
        Back to Doctors
      </Button>
    ),
  }

  /* Unknown ID: show a not-found message instead of the form. */
  if (isEdit && !editing) {
    return (
      <ClinicPage {...frame} title="Doctor not found">
        <EmptyState
          variant="no-results"
          title={`No doctor with ID "${editId}"`}
          description="The doctor may have been removed. You can add a new doctor instead."
          action={
            <LinkButton to="/admin/staff/new" icon={<Icon name="userPlus" />}>
              Add New Doctor
            </LinkButton>
          }
        />
      </ClinicPage>
    )
  }

  /* ---------- Field helpers ---------- */
  const validateField = (name, value = values[name]) => {
    const msg = rules[name](String(value).trim())
    setErrors((e) => ({ ...e, [name]: msg }))
    return msg
  }

  const set = (name, raw) => {
    const value = ['phone', 'slmcNo'].includes(name) ? raw.replace(/\D/g, '') : raw // digits only
    setValues((v) => ({ ...v, [name]: value }))
    setDirty(true)
    if (errors[name]) validateField(name, value) // re-check a field that is already showing an error
  }

  /* Props for a common field: value, change handler and validation. */
  const bind = (name) => ({
    id: name,
    name,
    value: values[name],
    required: Boolean(rules[name]),
    error: errors[name],
    onChange: (value) => set(name, value),
    onBlur: rules[name] ? () => validateField(name) : undefined,
  })

  /* Only active specializations, plus the doctor's current one when editing (even if it is now inactive). */
  const specOptions = specializations.filter(
    (s) => s.status === 'Active' || (editing && s.name === editing.specialization),
  )

  /* ---------- Photo ---------- */
  const choosePhoto = (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    setPhotoError('')
    if (!file) return
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setPhotoError('Only JPG or PNG images are allowed')
      return
    }
    if (file.size > 1024 * 1024) {
      setPhotoError('The image must be 1 MB or smaller')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setValues((v) => ({ ...v, photo: reader.result }))
      setDirty(true)
    }
    reader.readAsDataURL(file)
  }

  /* ---------- Save ---------- */
  const submit = (e) => {
    e.preventDefault()
    const found = {}
    Object.keys(rules).forEach((name) => {
      found[name] = rules[name](String(values[name]).trim())
    })
    setErrors(found)
    const firstBad = Object.keys(rules).find((name) => found[name])
    if (firstBad) {
      document.getElementById(firstBad)?.focus()
      showToast('Please fix the highlighted fields', 'error')
      return
    }

    const v = (n) => String(values[n]).trim()
    const doctor = {
      id: initial.id,
      title: v('title'),
      fullName: v('fullName').replace(/\s+/g, ' '),
      gender: v('gender'),
      nic: v('nic').toUpperCase(),
      specialization: v('specialization'),
      qualification: v('qualification'),
      slmcNo: v('slmcNo'),
      experience: Number(v('experience')),
      fee: Number(v('fee')),
      room: v('room'),
      phone: v('phone'),
      email: v('email').toLowerCase(),
      address: v('address'),
      bio: v('bio'),
      status: values.status,
      photo: values.photo,
    }

    const list = [...doctors]
    const index = list.findIndex((d) => d.id === doctor.id)
    if (index >= 0) list[index] = doctor
    else list.push(doctor)

    try {
      saveData('doctors', list)
    } catch {
      showToast('Could not save — the photo may be too large for browser storage', 'error')
      return
    }

    setDirty(false)
    showToast(
      isEdit
        ? `${doctor.title} ${doctor.fullName} was updated`
        : `${doctor.title} ${doctor.fullName} was added (${doctor.id})`,
    )
    // Back to the doctors list, with the saved doctor highlighted.
    navigate(`/admin/staff?highlight=${encodeURIComponent(doctor.id)}`)
  }

  const reset = () => {
    if (dirty && !window.confirm('Clear your changes and start again?')) return
    setValues(initial)
    setErrors({})
    setPhotoError('')
    setDirty(false)
  }

  /* ---------- Preview ---------- */
  const name = values.fullName.trim()
  const avatarContent = values.photo ? (
    <img src={values.photo} alt="" className="size-full object-cover" />
  ) : (
    initials(name) || '?'
  )

  return (
    <ClinicPage
      {...frame}
      title={isEdit ? `Edit ${editing.title} ${editing.fullName}` : 'Add New Doctor'}
      subtitle={
        isEdit
          ? "Update the doctor's details and save your changes."
          : "Fill in the doctor's details to add them to the clinic."
      }
    >
      <form
        className="grid grid-cols-[minmax(0,1fr)_340px] items-start gap-6 max-[1280px]:grid-cols-1"
        noValidate
        onSubmit={submit}
      >
        {/* Left: form sections */}
        <div className="flex flex-col gap-5">
          <FormSection icon="user" title="Personal Information" subtitle="Basic details about the doctor">
            <InputField
              id="doctorId"
              label="Doctor ID"
              value={initial.id}
              readOnly
              helperText="Generated automatically"
            />
            <Select
              {...bind('gender')}
              label="Gender"
              placeholder="Select gender"
              options={['Male', 'Female', 'Other']}
            />
            <div className="flex gap-2.5 col-span-2 max-[640px]:col-auto max-[900px]:col-auto">
              <Select
                label="Title"
                value={values.title}
                onChange={(value) => set('title', value)}
                options={['Dr.', 'Prof.']}
              />
              <InputField
                {...bind('fullName')}
                className="flex-1"
                label="Full Name"
                placeholder="e.g. Nimal Perera"
                maxLength={60}
              />
            </div>
            <InputField
              {...bind('nic')}
              className="col-span-2 max-[640px]:col-auto max-[900px]:col-auto"
              label="NIC Number"
              placeholder="e.g. 197812345678 or 781234567V"
              maxLength={12}
              helperText="12 digits, or 9 digits followed by V or X"
            />
          </FormSection>

          <FormSection
            icon="briefcase"
            title="Professional Information"
            subtitle="Specialization, qualifications and consultation details"
          >
            <Select
              {...bind('specialization')}
              label="Specialization"
              placeholder="Select specialization"
              options={specOptions.map((s) => s.name)}
            />
            <InputField
              {...bind('slmcNo')}
              label="SLMC Registration No."
              placeholder="e.g. 18452"
              maxLength={6}
              inputMode="numeric"
              helperText="Sri Lanka Medical Council number (4–6 digits)"
            />
            <InputField
              {...bind('qualification')}
              className="col-span-2 max-[640px]:col-auto max-[900px]:col-auto"
              label="Qualifications"
              placeholder="e.g. MBBS, MD (Cardiology)"
              maxLength={100}
            />
            <InputField
              {...bind('experience')}
              label="Years of Experience"
              type="number"
              min="0"
              max="60"
              placeholder="e.g. 10"
            />
            <InputField
              {...bind('fee')}
              label="Consultation Fee (LKR)"
              type="number"
              min="0"
              step="50"
              placeholder="e.g. 2500"
            />
            <InputField
              {...bind('room')}
              className="col-span-2 max-[640px]:col-auto max-[900px]:col-auto"
              label="Consultation Room"
              placeholder="e.g. Room 12"
              maxLength={30}
            />
          </FormSection>

          <FormSection icon="phone" title="Contact Information" subtitle="How patients and staff can reach the doctor">
            <InputField
              {...bind('phone')}
              label="Phone Number"
              placeholder="07XXXXXXXX"
              maxLength={10}
              inputMode="numeric"
            />
            <InputField
              {...bind('email')}
              label="Email Address"
              type="email"
              placeholder="name@curaclinic.lk"
              maxLength={80}
            />
            <InputField
              {...bind('address')}
              className="col-span-2 max-[640px]:col-auto max-[900px]:col-auto"
              label="Address"
              placeholder="e.g. 25, Galle Road, Colombo 03"
              maxLength={120}
            />
            <Textarea
              {...bind('bio')}
              className="col-span-2 max-[640px]:col-auto max-[900px]:col-auto"
              label="Short Bio"
              maxLength={300}
              showCount
              placeholder="A short description shown on the doctor's profile"
            />
          </FormSection>

          <div className="flex items-center justify-between px-[22px] py-4 border border-divider bg-white rounded-[10px]">
            <p className="text-[13px] text-muted">
              <span className="text-danger">*</span> Required fields
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <Button variant="secondary" onClick={leavePage}>
                Cancel
              </Button>
              <Button variant="secondary" onClick={reset}>
                Reset
              </Button>
              <Button type="submit" icon={<Icon name={isEdit ? 'save' : 'userPlus'} />}>
                {isEdit ? 'Update Doctor' : 'Add Doctor'}
              </Button>
            </div>
          </div>
        </div>

        {/* Right: photo, status, preview */}
        <aside className="sticky flex flex-col gap-5 top-7 max-[1280px]:static max-[1280px]:grid max-[1280px]:grid-cols-3 max-[1280px]:-order-1 max-[900px]:grid-cols-1">
          <section className="border border-divider bg-white rounded-[10px]">
            <div className="flex flex-col items-center p-5 text-center max-[640px]:p-3.5">
              <div className="grid place-items-center size-28 mb-3.5 border-4 border-white overflow-hidden rounded-full bg-[#EFF6FF] text-primary text-[34px] font-bold shadow-[0_0_0_1px_#e2e8f0]">
                {values.photo ? avatarContent : initials(name) || <Icon name="user" size={40} />}
              </div>
              <p className="font-semibold">Profile Photo</p>
              <p className="text-[12px] text-muted">JPG or PNG, up to 1 MB</p>
              <div className="flex gap-2 mt-3.5">
                <Button
                  variant="secondary"
                  icon={<Icon name="upload" />}
                  onClick={() => document.getElementById('photoInput').click()}
                >
                  Upload
                </Button>
                {values.photo && (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setValues((v) => ({ ...v, photo: '' }))
                      setDirty(true)
                    }}
                  >
                    Remove
                  </Button>
                )}
              </div>
              <input type="file" id="photoInput" accept="image/png, image/jpeg" hidden onChange={choosePhoto} />
              {photoError && (
                <p className="mt-2 text-[13px] text-danger" role="alert">
                  {photoError}
                </p>
              )}
            </div>
          </section>

          <section className="border border-divider bg-white rounded-[10px]">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-divider max-[640px]:flex-wrap">
              <div className="grid place-items-center size-9 rounded-[6px] bg-[#EFF6FF] text-primary shrink-0">
                <Icon name="shield" />
              </div>
              <div>
                <h2 className="text-[16px] leading-6 font-medium">
                  Status <span className="text-danger">*</span>
                </h2>
                <p className="text-[12px] text-muted">Only active doctors can take appointments</p>
              </div>
            </div>
            <div className="flex flex-col gap-2.5 p-5 max-[640px]:p-3.5">
              {STATUS_OPTIONS.map(([s, note]) => (
                <label
                  key={s}
                  className="flex items-center gap-3 px-3.5 py-3 border border-divider rounded-[6px] cursor-pointer transition-colors duration-150 hover:bg-app-background has-checked:border-primary has-checked:bg-[#EFF6FF]"
                >
                  <input
                    type="radio"
                    name="status"
                    value={s}
                    checked={values.status === s}
                    onChange={() => set('status', s)}
                    className="size-4 accent-primary"
                  />
                  <span className="flex flex-col">
                    <strong className="text-[13px] font-semibold">{s}</strong>
                    <small className="text-[12px] text-muted">{note}</small>
                  </span>
                </label>
              ))}
            </div>
          </section>

          <section className="border border-divider bg-white rounded-[10px]">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-divider max-[640px]:flex-wrap">
              <div>
                <h2 className="text-[16px] leading-6 font-medium">Profile Preview</h2>
                <p className="text-[12px] text-muted">How the doctor will appear in lists</p>
              </div>
            </div>
            <div className="p-5 max-[640px]:p-3.5">
              <div className="flex items-center gap-3 pb-4 border-b border-divider">
                <div className="grid place-items-center size-12 overflow-hidden rounded-full bg-[#EFF6FF] text-primary font-semibold text-[16px] shrink-0">
                  {avatarContent}
                </div>
                <div className="min-w-0">
                  <div className="truncate font-semibold text-[14px]">
                    {name ? `${values.title} ${name}` : 'Doctor name'}
                  </div>
                  <div className="truncate text-[12px] text-muted">{values.specialization || 'Specialization'}</div>
                </div>
              </div>
              <dl className="flex flex-col gap-3 pt-4">
                <div className="flex items-center justify-between">
                  <dt className="text-muted text-[13px]">Status</dt>
                  <dd className="font-semibold text-[13px]">
                    <StatusBadge status={DOCTOR_BADGE[values.status]} />
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted text-[13px]">Experience</dt>
                  <dd className="font-semibold text-[13px]">
                    {values.experience !== '' ? `${values.experience} years` : '—'}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted text-[13px]">Fee</dt>
                  <dd className="font-semibold text-[13px]">
                    {values.fee !== '' ? `LKR ${Number(values.fee).toLocaleString('en-LK')}` : '—'}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted text-[13px]">Room</dt>
                  <dd className="font-semibold text-[13px]">{values.room.trim() || '—'}</dd>
                </div>
              </dl>
            </div>
          </section>
        </aside>
      </form>
    </ClinicPage>
  )
}

function FormSection({ icon, title, subtitle, children }) {
  return (
    <section className="border border-divider bg-white rounded-[10px]">
      <div className="flex items-center gap-3 px-5 py-4 border-b border-divider max-[640px]:flex-wrap">
        <div className="grid place-items-center size-9 rounded-[6px] bg-[#EFF6FF] text-primary shrink-0">
          <Icon name={icon} />
        </div>
        <div>
          <h2 className="text-[16px] leading-6 font-medium">{title}</h2>
          <p className="text-[12px] text-muted">{subtitle}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 items-start gap-x-5 gap-y-[18px] p-5 max-[640px]:grid-cols-1 max-[640px]:p-3.5 max-[900px]:grid-cols-1">
        {children}
      </div>
    </section>
  )
}
