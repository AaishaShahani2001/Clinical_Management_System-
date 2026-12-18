import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import Button from '../../../components/common/Button.jsx'
import InputField from '../../../components/common/InputField.jsx'
import Select from '../../../components/common/Select.jsx'
import {
  getPatientDirectory,
  patientStatusOptions,
  updatePatientRecord,
} from './data/mockPatients.js'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const genderOptions = [
  { value: 'Female', label: 'Female' },
  { value: 'Male', label: 'Male' },
]

function validatePatient(values) {
  const errors = {}
  const name = values.name.trim()
  const email = values.email.trim()
  const phone = values.phone.trim()

  if (!name) errors.name = 'Enter the patient name.'
  else if (name.length < 2) errors.name = 'Enter at least 2 characters.'

  if (!email) errors.email = 'Enter an email address.'
  else if (!emailPattern.test(email)) errors.email = 'Enter a valid email address.'

  if (!phone) errors.phone = 'Enter a phone number.'
  else {
    const digits = phone.replace(/\D/g, '')
    if (digits.length < 7 || digits.length > 15) errors.phone = 'Enter a valid phone number.'
  }

  if (!values.gender) errors.gender = 'Select a gender.'
  if (!values.dateOfBirth) errors.dateOfBirth = 'Enter a date of birth.'
  if (!values.status) errors.status = 'Select a status.'

  return errors
}

function PatientEdit() {
  const { patientId } = useParams()
  const navigate = useNavigate()
  const patient = getPatientDirectory().find((item) => item.id === patientId)
  const [values, setValues] = useState(() => (
    patient
      ? {
          name: patient.name,
          email: patient.email,
          phone: patient.phone,
          gender: patient.gender,
          dateOfBirth: patient.dateOfBirth,
          status: patient.status,
        }
      : null
  ))
  const [errors, setErrors] = useState({})

  if (!patient || !values) {
    return (
      <section className="rounded-[12px] border border-divider bg-white p-6">
        <h1 className="text-main-heading font-semibold text-body-text">Patient not found</h1>
        <p className="mt-2 text-body text-muted">This patient is no longer in the front desk list.</p>
        <Link to="/receptionist/patients" className="mt-4 inline-flex text-body font-semibold text-primary">
          Back to Patients
        </Link>
      </section>
    )
  }

  function updateField(field, value) {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = validatePatient(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    updatePatientRecord(patient.id, {
      name: values.name.trim(),
      email: values.email.trim(),
      phone: values.phone.trim(),
      gender: values.gender,
      dateOfBirth: values.dateOfBirth,
      status: values.status,
    })
    navigate('/receptionist/patients')
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <div>
        <p className="text-[11px] font-semibold tracking-[0.12em] text-muted uppercase">
          Patients
          <span className="px-1.5">/</span>
          <span className="text-primary">Edit</span>
        </p>
        <h1 className="mt-2 text-main-heading font-semibold text-body-text">Edit {patient.name}</h1>
        <p className="mt-1 text-body text-muted">Patient ID {patient.id}. Changes stay in this front desk list.</p>
      </div>

      <form className="flex flex-col gap-4 rounded-[12px] border border-divider bg-white p-5" onSubmit={handleSubmit} noValidate>
        <InputField
          id="patient-name"
          label="Full name"
          required
          value={values.name}
          error={errors.name}
          onChange={(value) => updateField('name', value)}
        />
        <InputField
          id="patient-email"
          label="Email"
          type="email"
          required
          value={values.email}
          error={errors.email}
          onChange={(value) => updateField('email', value)}
        />
        <InputField
          id="patient-phone"
          label="Phone"
          type="tel"
          required
          value={values.phone}
          error={errors.phone}
          onChange={(value) => updateField('phone', value)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            id="patient-gender"
            label="Gender"
            required
            value={values.gender}
            options={genderOptions}
            error={errors.gender}
            onChange={(value) => updateField('gender', value)}
          />
          <InputField
            id="patient-dob"
            label="Date of birth"
            type="date"
            required
            value={values.dateOfBirth}
            error={errors.dateOfBirth}
            onChange={(value) => updateField('dateOfBirth', value)}
          />
        </div>
        <Select
          id="patient-status"
          label="Status"
          required
          value={values.status}
          options={patientStatusOptions}
          error={errors.status}
          onChange={(value) => updateField('status', value)}
        />
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button type="submit">Save changes</Button>
          <Button variant="secondary" icon={<ArrowLeft />} onClick={() => navigate('/receptionist/patients')}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  )
}

export default PatientEdit
