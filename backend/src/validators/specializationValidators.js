import { toDbStatus } from '../utils/serializers.js'

const CODE_PATTERN = /^[A-Z0-9]{2,6}$/

function pushError(errors, field, message) {
  errors.push({ field, message })
}

export function validateSpecializationListQuery(req) {
  const errors = []
  const { page, limit, status } = req.query || {}

  if (page !== undefined && (!Number.isInteger(Number(page)) || Number(page) < 1)) {
    pushError(errors, 'page', 'Page must be a positive integer.')
  }

  if (limit !== undefined && (!Number.isInteger(Number(limit)) || Number(limit) < 1 || Number(limit) > 100)) {
    pushError(errors, 'limit', 'Limit must be between 1 and 100.')
  }

  if (status !== undefined && status !== '') {
    const dbStatus = toDbStatus(status)
    if (!['ACTIVE', 'INACTIVE'].includes(dbStatus)) {
      pushError(errors, 'status', 'Status must be Active or Inactive.')
    }
  }

  return {
    valid: errors.length === 0,
    message: 'Validation failed',
    errors,
  }
}

export function validateSpecializationPayload(req) {
  const body = req.body || {}
  const errors = []

  const name = String(body.name ?? '').trim()
  const code = String(body.code ?? '').trim().toUpperCase()
  const description = String(body.description ?? '').trim()

  if (!name) {
    pushError(errors, 'name', 'Specialization name is required.')
  } else if (name.length < 2 || name.length > 80) {
    pushError(errors, 'name', 'Specialization name must be between 2 and 80 characters.')
  }

  if (!code) {
    pushError(errors, 'code', 'Specialization code is required.')
  } else if (!CODE_PATTERN.test(code)) {
    pushError(errors, 'code', 'Code must be 2 to 6 uppercase letters or digits.')
  }

  if (description.length > 500) {
    pushError(errors, 'description', 'Description cannot exceed 500 characters.')
  }

  if (body.status !== undefined && body.status !== '') {
    const dbStatus = toDbStatus(body.status)
    if (!['ACTIVE', 'INACTIVE'].includes(dbStatus)) {
      pushError(errors, 'status', 'Status must be Active or Inactive.')
    }
  }

  return {
    valid: errors.length === 0,
    message: 'Validation failed',
    errors,
  }
}

export function validateSpecializationStatus(req) {
  const errors = []
  const dbStatus = toDbStatus(req.body?.status)

  if (!dbStatus || !['ACTIVE', 'INACTIVE'].includes(dbStatus)) {
    pushError(errors, 'status', 'Select a valid status (Active or Inactive).')
  }

  return {
    valid: errors.length === 0,
    message: 'Validation failed',
    errors,
  }
}
