import {
  DOCTOR_STATUS_TO_DB,
  DOCTOR_TITLE_TO_DB,
  GENDER_TO_DB,
  SLOT_OPTIONS,
} from '../constants/scheduling.js'

const NAME_PATTERN = /^[A-Za-z .'-]+$/
const NIC_PATTERN = /^(\d{9}[VvXx]|\d{12})$/
const SLMC_PATTERN = /^\d{4,6}$/
const PHONE_PATTERN = /^07\d{8}$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function pushError(errors, field, message) {
  errors.push({ field, message })
}

function normalizeDigits(value) {
  let next = String(value ?? '').replace(/\D/g, '')
  if (next.startsWith('94') && next.length >= 11) next = `0${next.slice(2)}`
  return next
}

export function validateDoctorListQuery(req) {
  const errors = []
  const { page, limit, status } = req.query || {}

  if (page !== undefined && (!Number.isInteger(Number(page)) || Number(page) < 1)) {
    pushError(errors, 'page', 'Page must be a positive integer.')
  }

  if (limit !== undefined && (!Number.isInteger(Number(limit)) || Number(limit) < 1 || Number(limit) > 100)) {
    pushError(errors, 'limit', 'Limit must be between 1 and 100.')
  }

  if (status !== undefined && status !== '' && !DOCTOR_STATUS_TO_DB[String(status).trim()]) {
    pushError(errors, 'status', 'Status must be Active, On Leave, or Inactive.')
  }

  return {
    valid: errors.length === 0,
    message: 'Validation failed',
    errors,
  }
}

export function validateDoctorPayload(req) {
  const body = req.body || {}
  const errors = []

  const fullName = String(body.fullName ?? body.name ?? '').trim()
  const title = body.title !== undefined && body.title !== '' ? String(body.title).trim() : 'Dr.'
  const gender = String(body.gender ?? '').trim()
  const nic = String(body.nic ?? '').trim()
  const slmcNo = String(body.slmcNo ?? '').trim()
  const qualification = String(body.qualification ?? '').trim()
  const phone = normalizeDigits(body.phone)
  const email = String(body.email ?? '').trim()
  const experience = body.experienceYears ?? body.experience
  const fee = body.consultationFee ?? body.fee
  const specialization = body.specializationId ?? body.specialization
  const slotMinutes = body.slotMinutes

  if (!DOCTOR_TITLE_TO_DB[title]) {
    pushError(errors, 'title', 'Title must be Dr. or Prof.')
  }

  if (!fullName) {
    pushError(errors, 'fullName', 'Full name is required.')
  } else if (fullName.length < 3 || fullName.length > 120) {
    pushError(errors, 'fullName', 'Name must be between 3 and 120 characters.')
  } else if (!NAME_PATTERN.test(fullName)) {
    pushError(errors, 'fullName', 'Use letters, spaces, dots, apostrophes, and hyphens only.')
  }

  if (!gender || !GENDER_TO_DB[gender]) {
    pushError(errors, 'gender', 'Select a valid gender.')
  }

  if (!nic) {
    pushError(errors, 'nic', 'NIC number is required.')
  } else if (!NIC_PATTERN.test(nic)) {
    pushError(errors, 'nic', 'Enter a valid NIC (e.g. 197812345678 or 781234567V).')
  }

  if (!specialization) {
    pushError(errors, 'specializationId', 'Please select a specialization.')
  }

  if (!slmcNo) {
    pushError(errors, 'slmcNo', 'SLMC registration number is required.')
  } else if (!SLMC_PATTERN.test(slmcNo)) {
    pushError(errors, 'slmcNo', 'SLMC registration number must be 4 to 6 digits.')
  }

  if (!qualification || qualification.length < 2 || qualification.length > 100) {
    pushError(errors, 'qualification', 'Qualifications must be between 2 and 100 characters.')
  }

  if (experience === undefined || experience === null || String(experience).trim() === '') {
    pushError(errors, 'experienceYears', 'Years of experience is required.')
  } else {
    const expNum = Number(experience)
    if (!Number.isInteger(expNum) || expNum < 0 || expNum > 60) {
      pushError(errors, 'experienceYears', 'Enter a whole number from 0 to 60.')
    }
  }

  if (fee === undefined || fee === null || String(fee).trim() === '') {
    pushError(errors, 'consultationFee', 'Consultation fee is required.')
  } else {
    const feeNum = Number(fee)
    if (!Number.isFinite(feeNum) || feeNum < 500 || feeNum > 50000) {
      pushError(errors, 'consultationFee', 'Enter an amount from LKR 500 to 50,000.')
    }
  }

  if (!phone) {
    pushError(errors, 'phone', 'Phone number is required.')
  } else if (!PHONE_PATTERN.test(phone)) {
    pushError(errors, 'phone', 'Use the format 07XXXXXXXX.')
  }

  if (!email) {
    pushError(errors, 'email', 'Email address is required.')
  } else if (!EMAIL_PATTERN.test(email)) {
    pushError(errors, 'email', 'Enter a valid email address.')
  }

  if (body.status !== undefined && body.status !== '' && !DOCTOR_STATUS_TO_DB[String(body.status).trim()]) {
    pushError(errors, 'status', 'Status must be Active, On Leave, or Inactive.')
  }

  if (slotMinutes !== undefined && slotMinutes !== '' && !SLOT_OPTIONS.includes(Number(slotMinutes))) {
    pushError(errors, 'slotMinutes', `Slot duration must be one of ${SLOT_OPTIONS.join(', ')} minutes.`)
  }

  if (body.room && String(body.room).trim().length > 30) {
    pushError(errors, 'room', 'Room cannot exceed 30 characters.')
  }

  if (body.address && String(body.address).trim().length > 120) {
    pushError(errors, 'address', 'Address cannot exceed 120 characters.')
  }

  if (body.bio && String(body.bio).trim().length > 300) {
    pushError(errors, 'bio', 'Bio cannot exceed 300 characters.')
  }

  return {
    valid: errors.length === 0,
    message: 'Validation failed',
    errors,
  }
}

export function validateDoctorStatus(req) {
  const errors = []
  const status = String(req.body?.status ?? '').trim()

  if (!status || !DOCTOR_STATUS_TO_DB[status]) {
    pushError(errors, 'status', 'Select a valid doctor status (Active, On Leave, or Inactive).')
  }

  return {
    valid: errors.length === 0,
    message: 'Validation failed',
    errors,
  }
}
