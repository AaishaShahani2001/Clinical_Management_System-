export function createError(message, statusCode = 500, errors = []) {
  const error = new Error(message)
  error.statusCode = statusCode
  error.errors = errors
  return error
}

export function parseResourceId(value) {
  const match = String(value ?? '').match(/(\d+)$/)
  if (!match) return null
  const id = Number(match[1])
  return Number.isInteger(id) && id > 0 ? id : null
}
