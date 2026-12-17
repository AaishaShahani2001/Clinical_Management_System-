import api from './api.js'

/**
 * Authentication service.
 *
 * VITE_USE_MOCK_AUTH=true  -> demo auth stored in localStorage (no backend needed).
 * VITE_USE_MOCK_AUTH=false -> real API calls. Endpoints expected from the auth backend:
 *   POST /auth/login           { identifier, password, role }      -> { token, user }
 *   POST /auth/register        { name, email, contact, password, role } -> { token, user }
 *   POST /auth/forgot-password { email }                            -> { message }
 *   POST /auth/reset-password  { email, token, password }           -> { token, user }
 * where user = { id, name, email, role: 'patient' | 'doctor' | 'receptionist', patientId? }
 * If the teammate's API uses different paths/fields, only this file needs to change.
 */
const USE_MOCK = String(import.meta.env.VITE_USE_MOCK_AUTH ?? 'true') !== 'false'

const USERS_KEY = 'curaclinic_users'
const SESSION_KEY = 'curaclinic_session'
const TOKEN_KEY = 'curaclinic_token'

const seedUsers = [
  { id: 'U-1', name: 'Dr. Nimal Perera', email: 'dr.perera@gmail.com', contact: 'MED-4092', password: 'Doctor@12345', role: 'doctor', title: 'General Physician' },
  { id: 'U-2', name: 'Kavindu Silva', email: 'patient@gmail.com', contact: '+94 77 123 4567', password: 'Patient@12345', role: 'patient', patientId: 'P-1042' },
  { id: 'U-3', name: 'Sanduni Fernando', email: 'reception@gmail.com', contact: 'EMP-2210', password: 'Reception@123', role: 'receptionist', title: 'Front Desk' },
]

function readUsers() {
  try {
    const stored = JSON.parse(localStorage.getItem(USERS_KEY))
    if (Array.isArray(stored) && stored.length) return stored
  } catch { /* ignore */ }
  localStorage.setItem(USERS_KEY, JSON.stringify(seedUsers))
  return seedUsers
}
const writeUsers = (users) => localStorage.setItem(USERS_KEY, JSON.stringify(users))
const publicUser = ({ password, ...rest }) => rest // eslint-disable-line no-unused-vars
const delay = (ms = 500) => new Promise((resolve) => setTimeout(resolve, ms))

function fail(message) {
  throw new Error(message)
}

export function getStoredSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY))
  } catch {
    return null
  }
}

function saveSession(user, token = `mock-token-${user.id}`, remember = true) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user))
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem('curaclinic_remember', String(remember))
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY)
  localStorage.removeItem(TOKEN_KEY)
}

export async function login({ identifier, password, role, remember }) {
  if (!USE_MOCK) {
    const { data } = await api.post('/auth/login', { identifier, password, role })
    saveSession(data.user, data.token, remember)
    return data.user
  }
  await delay()
  const id = identifier.trim().toLowerCase()
  const user = readUsers().find(
    (u) => u.email.toLowerCase() === id || u.contact?.toLowerCase() === id,
  )
  if (!user || user.password !== password) fail('Invalid email/ID or password.')
  if (user.role !== role) fail(`This account is not registered as ${roleLabel(role)}. Choose the correct tab.`)
  const safe = publicUser(user)
  saveSession(safe, undefined, remember)
  return safe
}

export async function register({ name, email, contact, password, role }) {
  if (!USE_MOCK) {
    const { data } = await api.post('/auth/register', { name, email, contact, password, role })
    saveSession(data.user, data.token)
    return data.user
  }
  await delay()
  const users = readUsers()
  if (users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
    fail('An account with this email already exists.')
  }
  const user = {
    id: `U-${Date.now()}`,
    name: name.trim(),
    email: email.trim(),
    contact: contact.trim(),
    password,
    role,
    ...(role === 'patient' ? { patientId: `P-${Math.floor(2000 + Math.random() * 7000)}` } : {}),
  }
  writeUsers([...users, user])
  const safe = publicUser(user)
  saveSession(safe)
  return safe
}

export async function forgotPassword({ email }) {
  if (!USE_MOCK) {
    const { data } = await api.post('/auth/forgot-password', { email })
    return data
  }
  await delay()
  const exists = readUsers().some((u) => u.email.toLowerCase() === email.trim().toLowerCase())
  if (!exists) fail('No account found with this email address.')
  return { message: 'Reset link sent.' }
}

export async function resetPassword({ email, token, password }) {
  if (!USE_MOCK) {
    const { data } = await api.post('/auth/reset-password', { email, token, password })
    saveSession(data.user, data.token)
    return data.user
  }
  await delay()
  const users = readUsers()
  const index = users.findIndex((u) => u.email.toLowerCase() === (email ?? '').toLowerCase())
  if (index < 0) fail('This reset link is invalid or has expired.')
  users[index] = { ...users[index], password }
  writeUsers(users)
  const safe = publicUser(users[index])
  saveSession(safe)
  return safe
}

export function roleLabel(role) {
  return { patient: 'Patient', doctor: 'Clinical Staff', receptionist: 'Receptionist' }[role] ?? role
}

export function homePathForRole(role) {
  return { doctor: '/doctor/dashboard', patient: '/patient/dashboard', receptionist: '/receptionist' }[role] ?? '/login'
}
