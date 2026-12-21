import dotenv from 'dotenv'

dotenv.config()

const missing = []

function readRequired(name) {
  const value = process.env[name]?.trim()
  if (!value) {
    missing.push(name)
    return ''
  }
  return value
}

function readOptional(name, fallback = '') {
  const value = process.env[name]?.trim()
  return value || fallback
}

const env = {
  nodeEnv: readOptional('NODE_ENV', 'development'),
  port: Number(readOptional('PORT', '5000')),
  databaseUrl: readRequired('DATABASE_URL'),
  jwtSecret: readRequired('JWT_SECRET'),
  jwtExpiresIn: readOptional('JWT_EXPIRES_IN', '1d'),
  frontendUrl: readOptional('FRONTEND_URL', 'http://localhost:5173'),
}

if (!Number.isInteger(env.port) || env.port <= 0) {
  throw new Error('Invalid configuration: PORT must be a positive integer.')
}

if (missing.length > 0) {
  throw new Error(
    `Missing required environment variable${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}. Copy .env.example to .env and provide the values.`,
  )
}

if (!env.databaseUrl.startsWith('mysql://')) {
  throw new Error(
    'Invalid configuration: DATABASE_URL must be a MySQL connection string that starts with mysql://.',
  )
}

export const isProduction = env.nodeEnv === 'production'

export default env
