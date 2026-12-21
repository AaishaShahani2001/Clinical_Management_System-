import { PrismaMariaDb } from '@prisma/adapter-mariadb'
import env from './env.js'

/**
 * Prisma 7 generates a TypeScript client into /generated/prisma.
 * The import path is resolved after `npx prisma generate`.
 */
const { PrismaClient } = await import('../../generated/prisma/client.ts')

const adapter = new PrismaMariaDb(env.databaseUrl)

const globalForPrisma = globalThis

const prisma =
  globalForPrisma.__cmsPrisma ??
  new PrismaClient({
    adapter,
  })

if (env.nodeEnv !== 'production') {
  globalForPrisma.__cmsPrisma = prisma
}

export async function connectDatabase() {
  await prisma.$connect()
  await prisma.$queryRaw`SELECT 1`
}

export async function disconnectDatabase() {
  await prisma.$disconnect()
}

export default prisma
