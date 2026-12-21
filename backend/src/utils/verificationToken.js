import { createHash, randomBytes } from 'node:crypto'

export function createVerificationToken() {
  return randomBytes(32).toString('hex')
}

export function hashVerificationToken(token) {
  return createHash('sha256').update(String(token || '')).digest('hex')
}
