const BLOCKED_KEYS = new Set([
  'password',
  'passwordHash',
  'confirmPassword',
  'token',
  'refreshToken',
  'accessToken',
  'photo',
  'diagnosis',
  'symptoms',
  'chiefComplaint',
  'examinationFindings',
  'doctorNotes',
  'treatmentPlan',
  'nationalId',
  'nic',
])

export function sanitizeAuditValues(value) {
  if (value === null || value === undefined) return null
  if (Array.isArray(value)) return value.map((item) => sanitizeAuditValues(item))
  if (typeof value !== 'object') return value

  return Object.entries(value).reduce((safe, [key, nested]) => {
    if (BLOCKED_KEYS.has(key)) return safe
    safe[key] = sanitizeAuditValues(nested)
    return safe
  }, {})
}
