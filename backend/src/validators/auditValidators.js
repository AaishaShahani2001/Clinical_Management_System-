import { parseDateBound } from '../utils/filter.js'

function pushError(errors, field, message) {
  errors.push({ field, message })
}

function validateListQuery(req, { requireStatus = false } = {}) {
  const errors = []
  const page = req.query?.page
  const limit = req.query?.limit
  const from = req.query?.from
  const to = req.query?.to
  const status = req.query?.status

  if (page !== undefined && (!Number.isInteger(Number(page)) || Number(page) < 1)) {
    pushError(errors, 'page', 'Page must be a positive integer.')
  }

  if (limit !== undefined && (!Number.isInteger(Number(limit)) || Number(limit) < 1 || Number(limit) > 100)) {
    pushError(errors, 'limit', 'Limit must be between 1 and 100.')
  }

  if (from && !parseDateBound(from)) {
    pushError(errors, 'from', 'Enter a valid start date.')
  }

  if (to && !parseDateBound(to, true)) {
    pushError(errors, 'to', 'Enter a valid end date.')
  }

  if (requireStatus && status) {
    const normalized = String(status).trim().toUpperCase()
    if (!['SUCCESSFUL', 'FAILED', 'WARNING', 'SUCCESS'].includes(normalized)) {
      pushError(errors, 'status', 'Select a valid audit status.')
    }
  }

  return {
    valid: errors.length === 0,
    message: 'Validation failed',
    errors,
  }
}

export function validateAuditHistoryQuery(req) {
  return validateListQuery(req)
}

export function validateAuditLogQuery(req) {
  return validateListQuery(req, { requireStatus: true })
}
