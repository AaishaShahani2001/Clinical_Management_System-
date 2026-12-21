const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function pushError(errors, field, message) {
  errors.push({ field, message })
}

export function validateSignup(req) {
  const errors = []
  const fullName = String(req.body?.fullName || req.body?.name || '').trim()
  const email = String(req.body?.email || '').trim()
  const phone = String(req.body?.phone || '').trim()
  const password = String(req.body?.password || '')
  const confirmPassword = String(req.body?.confirmPassword || '')

  if (!fullName) pushError(errors, 'fullName', 'Enter your full name.')
  else if (fullName.length < 2) pushError(errors, 'fullName', 'Enter at least 2 characters.')

  if (!email) pushError(errors, 'email', 'Enter your email address.')
  else if (!EMAIL_PATTERN.test(email)) pushError(errors, 'email', 'Enter a valid email address.')

  if (phone) {
    const digits = phone.replace(/\D/g, '')
    if (digits.length < 7 || digits.length > 15) {
      pushError(errors, 'phone', 'Enter a valid phone number.')
    }
  }

  if (!password) pushError(errors, 'password', 'Create a password.')
  else if (password.length < 8) pushError(errors, 'password', 'Use at least 8 characters.')

  if (!confirmPassword) pushError(errors, 'confirmPassword', 'Confirm your password.')
  else if (confirmPassword !== password) pushError(errors, 'confirmPassword', 'Passwords do not match.')

  return {
    valid: errors.length === 0,
    message: 'Validation failed',
    errors,
  }
}

export function validateVerifyEmail(req) {
  const errors = []
  const token = String(req.body?.token || req.query?.token || '').trim()
  if (!token) pushError(errors, 'token', 'Enter the verification token.')
  else if (!/^[a-f0-9]{64}$/i.test(token)) pushError(errors, 'token', 'The verification link is invalid.')

  return {
    valid: errors.length === 0,
    message: 'Validation failed',
    errors,
  }
}

export function validateLogin(req) {
  const errors = []
  const identifier = String(req.body?.identifier || req.body?.email || '').trim()
  const password = String(req.body?.password || '')

  if (!identifier) pushError(errors, 'identifier', 'Enter your email address or username.')
  if (!password) pushError(errors, 'password', 'Enter your password.')

  return {
    valid: errors.length === 0,
    message: 'Validation failed',
    errors,
  }
}
