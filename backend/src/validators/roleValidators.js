function pushError(errors, field, message) {
  errors.push({ field, message })
}

export function validateRolePayload(req) {
  const errors = []
  const name = req.body?.name !== undefined ? String(req.body.name).trim() : undefined
  const description = req.body?.description !== undefined ? String(req.body.description).trim() : undefined

  if (req.method === 'POST' && !name) {
    pushError(errors, 'name', 'Enter a role name.')
  }

  if (name !== undefined && name.length < 2) {
    pushError(errors, 'name', 'Enter a role name.')
  }

  if (req.method === 'POST' && !description) {
    pushError(errors, 'description', 'Enter a short description.')
  }

  if (description !== undefined && description.length > 240) {
    pushError(errors, 'description', 'Keep the description under 240 characters.')
  }

  return {
    valid: errors.length === 0,
    message: 'Validation failed',
    errors,
  }
}

export function validateRolePermissions(req) {
  const errors = []
  const permissions = req.body?.permissions

  if (!permissions || typeof permissions !== 'object' || Array.isArray(permissions)) {
    pushError(errors, 'permissions', 'Provide a permissions object.')
  }

  return {
    valid: errors.length === 0,
    message: 'Validation failed',
    errors,
  }
}
