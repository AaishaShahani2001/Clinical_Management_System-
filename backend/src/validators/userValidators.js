import { toDbStatus } from '../utils/serializers.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const ALLOWED_STATUSES = new Set(['ACTIVE', 'INACTIVE', 'PENDING', 'SUSPENDED'])

function pushError(errors, field, message) {
  errors.push({ field, message })
}

export function validateUserUpdate(req) {
  const errors = []
  const email = req.body?.email !== undefined ? String(req.body.email).trim() : undefined
  const name = req.body?.name !== undefined ? String(req.body.name).trim() : undefined

  if (name !== undefined && name.length < 2) {
    pushError(errors, 'name', 'Enter a valid name.')
  }

  if (email !== undefined && !EMAIL_PATTERN.test(email)) {
    pushError(errors, 'email', 'Enter a valid email address.')
  }

  return {
    valid: errors.length === 0,
    message: 'Validation failed',
    errors,
  }
}

export function validateRoleAssignment(req) {
  const errors = []
  const role = req.body?.role || req.body?.roleName || req.body?.roleId || req.body?.roleKey

  if (!role) {
    pushError(errors, 'role', 'Select a role to assign.')
  }

  return {
    valid: errors.length === 0,
    message: 'Validation failed',
    errors,
  }
}

export function validateStatusUpdate(req) {
  const errors = []
  const status = toDbStatus(req.body?.status)

  if (!status || !ALLOWED_STATUSES.has(status)) {
    pushError(errors, 'status', 'Select a valid account status.')
  }

  return {
    valid: errors.length === 0,
    message: 'Validation failed',
    errors,
  }
}

export function validateUserCreate(req) {
  const errors = []
  const name = String(req.body?.name || '').trim()
  const email = String(req.body?.email || '').trim()
  const role = req.body?.role || req.body?.roleName

  if (name.length < 2) pushError(errors, 'name', 'Enter a valid name.')
  if (!EMAIL_PATTERN.test(email)) pushError(errors, 'email', 'Enter a valid email address.')
  if (!role) pushError(errors, 'role', 'Select a role.')

  return {
    valid: errors.length === 0,
    message: 'Validation failed',
    errors,
  }
}
