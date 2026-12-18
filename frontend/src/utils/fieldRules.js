const PHONE_LENGTH = 10

/** Digits only, converted from a +94 number when pasted, capped at the clinic mobile length. */
export function localPhone(value) {
  let digits = String(value ?? '').replace(/\D/g, '')
  if (digits.startsWith('94') && digits.length >= 11) digits = `0${digits.slice(2)}`
  return digits.slice(0, PHONE_LENGTH)
}

/** Letters and single spaces. Digits and other characters are dropped, including on paste. */
export function personName(value) {
  return String(value ?? '')
    .replace(/[^\p{L}\s]/gu, '')
    .replace(/^\s+/, '')
    .replace(/[ \t]{2,}/g, ' ')
}

export function phoneError(value, required = false) {
  const digits = localPhone(value)
  if (!digits) return required ? 'Enter a phone number.' : ''
  if (!/^07\d{8}$/.test(digits)) return 'Enter 10 digits starting with 07.'
  return ''
}

export function nameError(value, requiredMessage) {
  const name = String(value ?? '').trim()
  if (!name) return requiredMessage || ''
  if (name.length < 2) return 'Enter at least 2 letters.'
  if (!/^[\p{L}]+(?: [\p{L}]+)*$/u.test(name)) return 'Use letters and spaces only.'
  return ''
}
