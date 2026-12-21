import { toDbStatus } from '../utils/serializers.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const NAME_PATTERN = /^[\p{L}][\p{L} '\-]*$/u
const PHONE_PATTERN = /^07\d{8}$/
const POSTAL_PATTERN = /^[A-Za-z0-9][A-Za-z0-9 -]{2,11}$/

const GENDERS = new Set(['Male', 'Female', 'Intersex', 'Non-binary', 'Prefer not to say', 'MALE', 'FEMALE', 'OTHER', 'INTERSEX', 'NON_BINARY', 'PREFER_NOT_TO_SAY'])
const BLOOD_GROUPS = new Set(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown', ''])
const CONTACT_METHODS = new Set(['SMS & Text', 'Phone Call', 'Email', 'SMS', 'PHONE_CALL', 'EMAIL'])

function pushError(errors, field, message) {
  errors.push({ field, message })
}

function digits(value) {
  let next = String(value ?? '').replace(/\D/g, '')
  if (next.startsWith('94') && next.length >= 11) next = `0${next.slice(2)}`
  return next
}

function nameError(value, requiredMessage) {
  const name = String(value ?? '').trim()
  if (!name) return requiredMessage
  if (name.length < 2) return 'Enter at least 2 letters.'
  if (!NAME_PATTERN.test(name)) return 'Use letters, spaces, hyphens, and apostrophes only.'
  return ''
}

function phoneError(value, required) {
  const phone = digits(value)
  if (!phone) return required ? 'Enter a phone number.' : ''
  if (!PHONE_PATTERN.test(phone)) return 'Enter 10 digits starting with 07.'
  return ''
}

function emailError(value, required) {
  const email = String(value ?? '').trim()
  if (!email) return required ? 'Enter an email address.' : ''
  if (!EMAIL_PATTERN.test(email)) return 'Enter a valid email address.'
  return ''
}

function dateOfBirthError(value) {
  if (!value) return 'Enter a date of birth.'
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`)
  if (Number.isNaN(date.getTime())) return 'Enter a valid date of birth.'
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  if (date > today) return 'Date of birth cannot be in the future.'
  const age = today.getFullYear() - date.getFullYear()
  if (age > 130) return 'Enter a valid date of birth.'
  return ''
}

export function validatePatientListQuery(req) {
  const errors = []
  const page = req.query?.page
  const limit = req.query?.limit

  if (page !== undefined && (!Number.isInteger(Number(page)) || Number(page) < 1)) {
    pushError(errors, 'page', 'Page must be a positive integer.')
  }

  if (limit !== undefined && (!Number.isInteger(Number(limit)) || Number(limit) < 1 || Number(limit) > 100)) {
    pushError(errors, 'limit', 'Limit must be between 1 and 100.')
  }

  return {
    valid: errors.length === 0,
    message: 'Validation failed',
    errors,
  }
}

export function validatePatientPayload(req) {
  const body = req.body || {}
  const errors = []
  const firstName = nameError(body.firstName, 'Enter the legal first name.')
  const lastName = nameError(body.lastName, 'Enter the legal last name.')
  const dob = dateOfBirthError(body.dateOfBirth)
  const phone = phoneError(body.primaryPhone || body.phone, true)
  const altPhone = phoneError(body.altPhone || body.alternatePhone, false)
  const email = emailError(body.email, true)
  const emergencyName = nameError(body.proxyName || body.emergencyName, 'Enter the emergency contact name.')
  const emergencyPhone = phoneError(body.emergencyPhone, true)
  const secondaryPhone = phoneError(body.proxySecondaryPhone, false)
  const proxyEmail = emailError(body.proxyEmail, false)

  if (firstName) pushError(errors, 'firstName', firstName)
  if (lastName) pushError(errors, 'lastName', lastName)
  if (dob) pushError(errors, 'dateOfBirth', dob)
  if (!body.gender || !GENDERS.has(String(body.gender))) pushError(errors, 'gender', 'Select a gender.')
  if (phone) pushError(errors, 'primaryPhone', phone)
  if (altPhone) pushError(errors, 'altPhone', altPhone)
  if (email) pushError(errors, 'email', email)
  if (!body.preferredContact || !CONTACT_METHODS.has(String(body.preferredContact))) {
    pushError(errors, 'preferredContact', 'Select a contact method.')
  }
  if (!String(body.address || '').trim()) pushError(errors, 'address', 'Enter the residential address.')
  if (!String(body.city || '').trim()) pushError(errors, 'city', 'Enter the city or municipality.')
  if (!String(body.postalCode || '').trim()) pushError(errors, 'postalCode', 'Enter the postal code.')
  else if (!POSTAL_PATTERN.test(String(body.postalCode).trim())) pushError(errors, 'postalCode', 'Enter a valid postal code.')
  if (!String(body.country || '').trim()) pushError(errors, 'country', 'Select a country of residence.')
  if (emergencyName) pushError(errors, 'proxyName', emergencyName)
  if (!String(body.relationship || body.emergencyRelationship || '').trim()) {
    pushError(errors, 'relationship', 'Select a relationship.')
  }
  if (emergencyPhone) pushError(errors, 'emergencyPhone', emergencyPhone)
  if (secondaryPhone) pushError(errors, 'proxySecondaryPhone', secondaryPhone)
  if (proxyEmail) pushError(errors, 'proxyEmail', proxyEmail)
  if (!body.proxyAuthorized && body.proxyAuthorized !== true) {
    pushError(errors, 'proxyAuthorized', 'Confirm this person may be contacted about care.')
  }
  if (body.bloodGroup && !BLOOD_GROUPS.has(String(body.bloodGroup))) {
    pushError(errors, 'bloodGroup', 'Select a valid blood group.')
  }
  if (String(body.heightCm || '').trim()) {
    const height = Number(body.heightCm)
    if (!Number.isFinite(height) || height < 30 || height > 250) {
      pushError(errors, 'heightCm', 'Enter a height between 30 and 250 cm.')
    }
  }
  if (String(body.weightKg || '').trim()) {
    const weight = Number(body.weightKg)
    if (!Number.isFinite(weight) || weight < 1 || weight > 400) {
      pushError(errors, 'weightKg', 'Enter a weight between 1 and 400 kg.')
    }
  }
  if (!body.confirmIntake) {
    pushError(errors, 'confirmIntake', 'Confirm this intake before submitting.')
  }

  return {
    valid: errors.length === 0,
    message: 'Validation failed',
    errors,
  }
}

export function validatePatientStatus(req) {
  const errors = []
  const status = toDbStatus(req.body?.status)
  if (!status || !['ACTIVE', 'INACTIVE'].includes(status)) {
    pushError(errors, 'status', 'Select a valid patient status.')
  }
  return {
    valid: errors.length === 0,
    message: 'Validation failed',
    errors,
  }
}
