import bcrypt from 'bcryptjs'

const SALT_ROUNDS = 12

export async function hashPassword(plainPassword) {
  if (!plainPassword || typeof plainPassword !== 'string') {
    throw new Error('A password is required before hashing.')
  }

  return bcrypt.hash(plainPassword, SALT_ROUNDS)
}

export async function comparePassword(plainPassword, passwordHash) {
  if (!plainPassword || !passwordHash) {
    return false
  }

  return bcrypt.compare(plainPassword, passwordHash)
}
