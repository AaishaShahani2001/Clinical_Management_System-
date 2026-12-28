import prisma from '../config/database.js'

/*
  Runs a Prisma interactive transaction and runs it again from the start when a
  unique value collides (Prisma P2002). Two requests at the same moment can read
  the same "latest" APT / INV / PAY code; retrying only the insert inside the
  same transaction would read the same old value again, so the whole step is
  repeated with fresh data. On the retry the business checks (slot conflicts,
  remaining balance, "already billed") also see the request that won.
*/
export async function runTransactionWithRetry(work, { attempts = 4 } = {}) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await prisma.$transaction(work)
    } catch (error) {
      if (error?.code !== 'P2002' || attempt >= attempts) throw error
    }
  }
}

// Row locks held until the transaction ends. Call them first in the
// transaction so every later read sees the latest committed data.
export function lockDoctorRow(tx, doctorId) {
  return tx.$queryRaw`SELECT id FROM doctors WHERE id = ${doctorId} FOR UPDATE`
}

export function lockInvoiceRow(tx, invoiceId) {
  return tx.$queryRaw`SELECT id FROM invoices WHERE id = ${invoiceId} FOR UPDATE`
}
