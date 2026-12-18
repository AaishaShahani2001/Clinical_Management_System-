import { localPhone, nameError, personName, phoneError } from '../../../../utils/fieldRules.js'

const DRAFT_KEY = 'cc_receptionist_patient_draft'
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function emptyMedication() {
  return { name: '', dosage: '', frequency: '', directions: '' }
}

export function emptyAllergy() {
  return { substance: '', classification: '', reaction: '', severity: 'Moderate' }
}

export function emptyAlertDraft() {
  return { title: '', severity: 'Medium', instructions: '' }
}

export function createPatientId(date = new Date(), taken = new Set()) {
  let id
  let guard = 0
  do {
    const serial = String(Math.floor(10000 + Math.random() * 90000))
    id = `PAT-${date.getFullYear()}-${serial}`
    guard += 1
  } while (taken.has(id) && guard < 20)
  return id
}

export function formatIntakeStamp(value) {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function createRegistration(date = new Date()) {
  return {
    patientId: createPatientId(date),
    registeredAt: date.toISOString(),
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    gender: '',
    nationalId: '',
    maritalStatus: '',
    nationality: '',
    photoName: '',
    language: 'English (US)',
    accommodations: {
      interpreter: false,
      wheelchair: false,
      vision: false,
      hearing: false,
    },
    primaryPhone: '',
    altPhone: '',
    email: '',
    preferredContact: 'SMS & Text',
    address: '',
    city: '',
    postalCode: '',
    country: 'United States',
    billingSame: true,
    proxyName: '',
    relationship: '',
    emergencyPhone: '',
    proxySecondaryPhone: '',
    proxyEmail: '',
    proxyAuthorized: false,
    bloodGroup: '',
    heightCm: '',
    weightKg: '',
    conditions: '',
    conditionFlags: [],
    surgeries: '',
    noSurgeries: false,
    medications: [emptyMedication()],
    allergies: [emptyAllergy()],
    nkda: false,
    history: '',
    alerts: [],
    alertDraft: emptyAlertDraft(),
    confirmIntake: false,
  }
}

export function patientAge(dateOfBirth, today = new Date()) {
  if (!dateOfBirth) return null
  const dob = new Date(`${dateOfBirth}T00:00:00`)
  if (Number.isNaN(dob.getTime())) return null
  let years = today.getFullYear() - dob.getFullYear()
  const month = today.getMonth() - dob.getMonth()
  if (month < 0 || (month === 0 && today.getDate() < dob.getDate())) years -= 1
  if (years < 0 || years > 130) return null
  let flag = ''
  if (years < 18) flag = 'Pediatric flag'
  else if (years >= 65) flag = 'Geriatric flag'
  const label = years < 1 ? 'Under 1 year' : `${years} year${years === 1 ? '' : 's'}`
  return { years, label, flag }
}

export function fullName(form) {
  return [form.firstName, form.lastName].map((part) => part.trim()).filter(Boolean).join(' ')
}

function composedAddress(form) {
  if (form.city.trim() || form.postalCode.trim()) {
    return [form.address, form.city, form.postalCode, form.country].map((part) => part.trim()).filter(Boolean).join(', ')
  }
  return form.address.trim()
}

function applyFieldRules(form) {
  return {
    ...form,
    firstName: personName(form.firstName),
    lastName: personName(form.lastName),
    proxyName: personName(form.proxyName),
    primaryPhone: localPhone(form.primaryPhone),
    altPhone: localPhone(form.altPhone),
    emergencyPhone: localPhone(form.emergencyPhone),
    proxySecondaryPhone: localPhone(form.proxySecondaryPhone),
  }
}

export function formFromPatient(patient) {
  const base = createRegistration()
  if (patient.intake && typeof patient.intake === 'object') {
    return applyFieldRules({
      ...base,
      ...patient.intake,
      patientId: patient.id,
      accommodations: { ...base.accommodations, ...(patient.intake.accommodations || {}) },
      alertDraft: { ...emptyAlertDraft(), ...(patient.intake.alertDraft || {}) },
      conditionFlags: Array.isArray(patient.intake.conditionFlags) ? patient.intake.conditionFlags : [],
      medications: Array.isArray(patient.intake.medications) && patient.intake.medications.length
        ? patient.intake.medications.map((row) => ({ ...emptyMedication(), ...row }))
        : [emptyMedication()],
      allergies: Array.isArray(patient.intake.allergies) && patient.intake.allergies.length
        ? patient.intake.allergies.map((row) => ({ ...emptyAllergy(), ...row }))
        : [emptyAllergy()],
      alerts: Array.isArray(patient.intake.alerts) ? patient.intake.alerts.map((alert) => ({ ...alert })) : [],
      confirmIntake: false,
    })
  }

  const parts = String(patient.name || '').trim().split(/\s+/).filter(Boolean)
  const firstName = parts.shift() || ''
  return applyFieldRules({
    ...base,
    patientId: patient.id,
    registeredAt: String(patient.registeredAt || '').includes('T')
      ? patient.registeredAt
      : `${patient.registeredAt || new Date().toISOString().slice(0, 10)}T08:00:00`,
    firstName,
    lastName: parts.join(' '),
    dateOfBirth: patient.dateOfBirth || '',
    gender: patient.gender || '',
    email: patient.email || '',
    primaryPhone: patient.phone || '',
    address: patient.address || '',
    country: 'Sri Lanka',
    bloodGroup: patient.bloodGroup || '',
    proxyName: patient.emergencyName || '',
    emergencyPhone: patient.emergencyPhone || '',
    relationship: patient.emergencyRelationship || '',
    proxyAuthorized: Boolean(patient.emergencyName),
    confirmIntake: false,
  })
}

export function toDirectoryRecord(form, previous) {
  const registeredAt = String(previous?.registeredAt || form.registeredAt || '').slice(0, 10)
  return {
    ...(previous || {}),
    id: previous?.id || form.patientId,
    name: fullName(form),
    email: form.email.trim(),
    phone: form.primaryPhone.trim(),
    gender: form.gender,
    dateOfBirth: form.dateOfBirth,
    bloodGroup: form.bloodGroup || previous?.bloodGroup || '',
    nationalId: form.nationalId.trim() || previous?.nationalId || '',
    address: composedAddress(form),
    emergencyName: form.proxyName.trim(),
    emergencyPhone: form.emergencyPhone.trim(),
    emergencyRelationship: form.relationship,
    status: previous?.status || 'active',
    registeredAt,
    intake: {
      ...form,
      patientId: previous?.id || form.patientId,
      confirmIntake: false,
      accommodations: { ...form.accommodations },
      conditionFlags: [...form.conditionFlags],
      medications: form.medications.map((row) => ({ ...row })),
      allergies: form.allergies.map((row) => ({ ...row })),
      alerts: form.alerts.map((alert) => ({ ...alert })),
      alertDraft: { ...form.alertDraft },
    },
  }
}

export function displayValue(value, fallback = 'Not provided') {
  const text = String(value ?? '').trim()
  return text || fallback
}

export function filledMedications(form) {
  return form.medications.filter((row) => row.name.trim())
}

export function filledAllergies(form) {
  if (form.nkda) return []
  return form.allergies.filter((row) => row.substance.trim())
}

export function selectedAccommodations(form) {
  const labels = {
    interpreter: 'Sign Language Interpreter',
    wheelchair: 'Wheelchair Mobility Assistance',
    vision: 'Visual Impairment Guidance',
    hearing: 'Hearing Impaired Support',
  }
  return Object.entries(form.accommodations)
    .filter(([, checked]) => checked)
    .map(([key]) => labels[key])
}

export function contactCompleteness(form) {
  const checks = [
    form.primaryPhone,
    form.email,
    form.address,
    form.city,
    form.postalCode,
    form.country,
    form.proxyName,
    form.relationship,
    form.emergencyPhone,
    form.proxyAuthorized,
  ]
  const done = checks.filter((item) => (typeof item === 'boolean' ? item : String(item).trim())).length
  return Math.round((done / checks.length) * 100)
}

export function toggleCondition(form, label) {
  const selected = form.conditionFlags.includes(label)
  const conditionFlags = selected
    ? form.conditionFlags.filter((item) => item !== label)
    : [...form.conditionFlags, label]
  const lines = form.conditions.split('\n').map((line) => line.trim()).filter(Boolean)
  const conditions = selected
    ? lines.filter((line) => line !== label).join('\n')
    : (lines.includes(label) ? lines : [...lines, label]).join('\n')
  return { conditionFlags, conditions }
}

function emailMessage(value, required) {
  const trimmed = String(value || '').trim()
  if (!trimmed) return required ? 'Enter an email address.' : ''
  if (!emailPattern.test(trimmed)) return 'Enter a valid email address.'
  return ''
}

export function validateStep(step, form) {
  const errors = {}

  if (step === 0) {
    const firstName = nameError(form.firstName, 'Enter the legal first name.')
    const lastName = nameError(form.lastName, 'Enter the legal last name.')
    if (firstName) errors.firstName = firstName
    if (lastName) errors.lastName = lastName
    if (!form.dateOfBirth) errors.dateOfBirth = 'Enter a date of birth.'
    else if (!patientAge(form.dateOfBirth)) errors.dateOfBirth = 'Enter a valid date of birth.'
    if (!form.gender) errors.gender = 'Select a gender.'
  }

  if (step === 1) {
    const phone = phoneError(form.primaryPhone, true)
    const altPhone = phoneError(form.altPhone, false)
    const email = emailMessage(form.email, true)
    const secondary = phoneError(form.proxySecondaryPhone, false)
    const proxyEmail = emailMessage(form.proxyEmail, false)
    if (phone) errors.primaryPhone = phone
    if (altPhone) errors.altPhone = altPhone
    if (email) errors.email = email
    if (!form.preferredContact) errors.preferredContact = 'Select a contact method.'
    if (!form.address.trim()) errors.address = 'Enter the residential address.'
    if (!form.city.trim()) errors.city = 'Enter the city or municipality.'
    if (!form.postalCode.trim()) errors.postalCode = 'Enter the postal code.'
    else if (!/^[A-Za-z0-9][A-Za-z0-9 -]{2,11}$/.test(form.postalCode.trim())) errors.postalCode = 'Enter a valid postal code.'
    if (!form.country) errors.country = 'Select a country of residence.'
    const proxyName = nameError(form.proxyName, 'Enter the emergency contact name.')
    if (proxyName) errors.proxyName = proxyName
    if (!form.relationship) errors.relationship = 'Select a relationship.'
    const emergency = phoneError(form.emergencyPhone, true)
    if (emergency) errors.emergencyPhone = emergency
    if (secondary) errors.proxySecondaryPhone = secondary
    if (proxyEmail) errors.proxyEmail = proxyEmail
    if (!form.proxyAuthorized) errors.proxyAuthorized = 'Confirm this person may be contacted about care.'
  }

  if (step === 2) {
    if (form.heightCm.trim()) {
      const height = Number(form.heightCm)
      if (!Number.isFinite(height) || height < 30 || height > 250) errors.heightCm = 'Enter a height between 30 and 250 cm.'
    }
    if (form.weightKg.trim()) {
      const weight = Number(form.weightKg)
      if (!Number.isFinite(weight) || weight < 1 || weight > 400) errors.weightKg = 'Enter a weight between 1 and 400 kg.'
    }
    form.medications.forEach((row, index) => {
      const dosage = String(row?.dosage || '')
      const frequency = String(row?.frequency || '')
      const directions = String(row?.directions || '')
      const name = String(row?.name || '')
      const touched = [dosage, frequency, directions].some((value) => value.trim())
      if (touched && !name.trim()) errors[`medication-${index}-name`] = 'Enter the medication name.'
    })
    if (!form.nkda) {
      form.allergies.forEach((row, index) => {
        const classification = String(row?.classification || '')
        const reaction = String(row?.reaction || '')
        const substance = String(row?.substance || '')
        const touched = [classification, reaction].some((value) => value.trim())
        if (touched && !substance.trim()) errors[`allergy-${index}-substance`] = 'Enter the allergen.'
      })
    }
    if (String(form.alertDraft?.title || '').trim() || String(form.alertDraft?.instructions || '').trim()) {
      errors.alertDraft = 'Save or clear the clinical alert before continuing.'
    }
  }

  if (step === 3 && !form.confirmIntake) {
    errors.confirmIntake = 'Confirm this intake before submitting.'
  }

  return errors
}

export function isRegistrationDirty(form) {
  const fresh = createRegistration()
  const ignored = new Set(['patientId', 'registeredAt'])
  return Object.entries(form).some(([key, value]) => {
    if (ignored.has(key)) return false
    if (key === 'accommodations') return Object.values(value).some(Boolean)
    if (key === 'alertDraft') return Boolean(String(value?.title || '').trim() || String(value?.instructions || '').trim())
    if (key === 'medications') {
      return value.some((row) => ['name', 'dosage', 'frequency', 'directions'].some((field) => String(row?.[field] || '').trim()))
    }
    if (key === 'allergies') {
      return value.some((row) => ['substance', 'classification', 'reaction'].some((field) => String(row?.[field] || '').trim()))
    }
    if (key === 'alerts' || key === 'conditionFlags') return value.length > 0
    if (typeof value === 'boolean') return value !== fresh[key]
    return String(value ?? '').trim() !== String(fresh[key] ?? '').trim()
  })
}

function normalizeDraft(parsed) {
  const base = createRegistration()
  return {
    ...base,
    ...parsed,
    patientId: parsed.patientId,
    registeredAt: parsed.registeredAt || base.registeredAt,
    accommodations: { ...base.accommodations, ...(parsed.accommodations || {}) },
    alertDraft: { ...emptyAlertDraft(), ...(parsed.alertDraft || {}) },
    conditionFlags: Array.isArray(parsed.conditionFlags) ? parsed.conditionFlags.filter((item) => typeof item === 'string') : [],
    medications: (Array.isArray(parsed.medications) && parsed.medications.length ? parsed.medications : [emptyMedication()]).map((row) => ({
      ...emptyMedication(),
      ...row,
    })),
    allergies: (Array.isArray(parsed.allergies) && parsed.allergies.length ? parsed.allergies : [emptyAllergy()]).map((row) => ({
      ...emptyAllergy(),
      ...row,
    })),
    alerts: (Array.isArray(parsed.alerts) ? parsed.alerts : []).map((alert) => ({
      title: String(alert?.title || ''),
      severity: String(alert?.severity || 'Medium'),
      instructions: String(alert?.instructions || ''),
    })),
  }
}

function allowedStep(form, requested) {
  const requestedStep = Math.min(Math.max(Number(requested) || 0, 0), 3)
  let furthest = 0
  for (let index = 0; index < 3; index += 1) {
    if (Object.keys(validateStep(index, form)).length > 0) return Math.min(requestedStep, furthest)
    furthest = index + 1
  }
  return Math.min(requestedStep, furthest)
}

export function loadDraft() {
  try {
    if (typeof sessionStorage === 'undefined') return null
    const raw = sessionStorage.getItem(DRAFT_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    const source = parsed.form?.patientId ? parsed.form : parsed
    if (!source?.patientId) return null
    const form = normalizeDraft(source)
    return { form, step: allowedStep(form, parsed.step) }
  } catch {
    return null
  }
}

export function saveDraft(form, step = 0) {
  sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ form, step }))
}

export function clearDraft() {
  try {
    sessionStorage.removeItem(DRAFT_KEY)
  } catch {
    // The intake can still be submitted in this session.
  }
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function printIntakeSummary(form) {
  const age = patientAge(form.dateOfBirth)
  const allergies = form.nkda
    ? 'No known allergies'
    : filledAllergies(form).map((row) => row.substance).join(', ') || 'Not provided'
  const popup = window.open('', '_blank', 'noopener,noreferrer')
  if (!popup) return false
  const row = (label, value) => `<tr><th>${escapeHtml(label)}</th><td>${escapeHtml(displayValue(value))}</td></tr>`
  popup.document.write(`<!DOCTYPE html><html><head><title>${escapeHtml(form.patientId)} intake summary</title>
    <style>
      body { font-family: Inter, sans-serif; color: #334155; margin: 32px; }
      h1 { font-size: 22px; margin-bottom: 4px; }
      p { color: #64748b; }
      table { width: 100%; border-collapse: collapse; margin-top: 16px; }
      th, td { text-align: left; border-bottom: 1px solid #e2e8f0; padding: 8px 6px; vertical-align: top; }
      th { width: 34%; color: #64748b; font-weight: 600; }
      .band { margin-top: 24px; border: 2px solid #2563eb; border-radius: 8px; padding: 12px 16px; }
    </style></head><body>
    <h1>${escapeHtml(fullName(form) || 'Patient intake')}</h1>
    <p>Front desk preview ${escapeHtml(form.patientId)}. This summary was not written to a clinic record.</p>
    <table>
      ${row('Patient ID', form.patientId)}
      ${row('Date of birth', form.dateOfBirth)}
      ${row('Age', age ? `${age.label}${age.flag ? ` · ${age.flag}` : ''}` : '')}
      ${row('Gender', form.gender)}
      ${row('Phone', form.primaryPhone)}
      ${row('Email', form.email)}
      ${row('Address', [form.address, form.city, form.postalCode, form.country].filter(Boolean).join(', '))}
      ${row('Emergency contact', `${form.proxyName} (${form.relationship}) ${form.emergencyPhone}`)}
      ${row('Allergies', allergies)}
      ${row('Alerts', form.alerts.map((alert) => alert.title).join(', '))}
    </table>
    <div class="band"><strong>Wristband preview</strong><br>${escapeHtml(fullName(form))} · ${escapeHtml(form.patientId)} · DOB ${escapeHtml(form.dateOfBirth || 'Not provided')} · ${escapeHtml(allergies)}</div>
    </body></html>`)
  popup.document.close()
  popup.focus()
  popup.print()
  return true
}
