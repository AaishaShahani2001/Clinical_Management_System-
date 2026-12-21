import prisma from '../config/database.js'

function db(tx) {
  return tx || prisma
}

export function createEmailVerification(data, tx) {
  return db(tx).emailVerification.create({ data })
}

export function findEmailVerificationByHash(tokenHash, tx) {
  return db(tx).emailVerification.findUnique({
    where: { tokenHash },
  })
}

export function markEmailVerificationUsed(id, tx) {
  return db(tx).emailVerification.update({
    where: { id },
    data: { usedAt: new Date() },
  })
}

export function expireOpenVerifications(email, tx) {
  return db(tx).emailVerification.updateMany({
    where: {
      email,
      usedAt: null,
    },
    data: { usedAt: new Date() },
  })
}
