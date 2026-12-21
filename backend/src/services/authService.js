import prisma from '../config/database.js'
import { ROLE_KEYS, ROLES } from '../constants/roles.js'
import { HTTP_STATUS } from '../constants/httpStatus.js'
import {
  findEmailVerificationByHash,
} from '../repositories/emailVerificationRepository.js'
import { findPatientsByEmail, linkPatientToUser } from '../repositories/patientRepository.js'
import { createUser, findUserByEmail, findUserByEmployeeId, updateUser } from '../repositories/userRepository.js'
import { findRoleByKey } from '../repositories/roleRepository.js'
import { createError } from '../utils/appError.js'
import { recordAuditHistory, recordAuditLog } from '../utils/auditLog.js'
import { signToken } from '../utils/jwt.js'
import { comparePassword, hashPassword } from '../utils/password.js'
import { serializeAuthUser } from '../utils/serializers.js'
import { hashVerificationToken } from '../utils/verificationToken.js'

function statusMessage(status) {
  if (status === 'PENDING') {
    return 'Your account is awaiting Admin review and role assignment.'
  }
  if (status === 'INACTIVE') {
    return 'This account is inactive. Contact the clinic administrator.'
  }
  if (status === 'SUSPENDED') {
    return 'This account is suspended. Contact the clinic administrator.'
  }
  return 'This account cannot sign in.'
}

function knownActor(user) {
  return {
    numericId: user.id,
    name: user.name,
    role: user.role?.name || 'Unauthenticated',
  }
}

export async function signup(payload, context = {}) {
  const fullName = String(payload.fullName || payload.name || '').trim()
  const email = String(payload.email || '').trim().toLowerCase()
  const phone = String(payload.phone || '').trim() || null
  const password = String(payload.password || '')

  const existing = await findUserByEmail(email)
  if (existing) {
    throw createError('An account with this email address already exists.', HTTP_STATUS.CONFLICT, [
      { field: 'email', message: 'This email address is already in use.' },
    ])
  }

  const matchingPatients = await findPatientsByEmail(email)
  if (matchingPatients.some((patient) => patient.userId)) {
    throw createError('An account with this email address already exists.', HTTP_STATUS.CONFLICT, [
      { field: 'email', message: 'This email address is already in use.' },
    ])
  }

  if (matchingPatients.length > 1) {
    throw createError('This email address cannot be used to create an account. Contact the clinic.', HTTP_STATUS.CONFLICT, [
      { field: 'email', message: 'Contact the clinic to finish account setup.' },
    ])
  }

  const matchedPatient = matchingPatients.length === 1 ? matchingPatients[0] : null
  const role = await findRoleByKey(matchedPatient ? ROLE_KEYS.PATIENT : ROLE_KEYS.VISITOR)
  if (!role) {
    throw createError(
      matchedPatient ? 'The Patient role is not configured.' : 'The Visitor role is not configured.',
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
    )
  }

  const user = await prisma.$transaction(async (tx) => {
    const created = await createUser({
      name: fullName,
      email,
      phone,
      passwordHash: await hashPassword(password),
      roleId: role.id,
      status: matchedPatient ? 'ACTIVE' : 'PENDING',
      designation: matchedPatient ? ROLES.PATIENT : ROLES.VISITOR,
    }, tx)

    if (matchedPatient) {
      const linked = await linkPatientToUser(matchedPatient.id, created.id, tx)
      if (linked.count !== 1) {
        throw createError('This patient record could not be linked.', HTTP_STATUS.CONFLICT)
      }
    }

    await recordAuditHistory({
      actor: knownActor(created),
      action: 'Registered account',
      module: 'User Management',
      entityType: 'User',
      entityId: `USR-${created.id}`,
      description: matchedPatient
        ? `${created.name} registered with a clinic patient email and was linked to the existing patient record.`
        : `${created.name} registered and is awaiting Admin role assignment.`,
      newValues: {
        name: created.name,
        email: created.email,
        phone: created.phone,
        role: created.role?.name || (matchedPatient ? ROLES.PATIENT : ROLES.VISITOR),
        status: matchedPatient ? 'ACTIVE' : 'PENDING',
      },
      ip: context.ip || null,
      tx,
    })

    return created
  })

  return {
    requiresVerification: false,
    user: serializeAuthUser(user),
  }
}

export async function verifyEmail(tokenValue, context = {}) {
  const token = String(tokenValue || '').trim()
  const record = await findEmailVerificationByHash(hashVerificationToken(token))

  if (!record || record.purpose !== 'PATIENT_SIGNUP') {
    throw createError('The verification link is invalid.', HTTP_STATUS.BAD_REQUEST)
  }
  if (record.usedAt) {
    throw createError('This verification link has already been used.', HTTP_STATUS.BAD_REQUEST)
  }
  if (record.expiresAt.getTime() <= Date.now()) {
    throw createError('This verification link has expired.', HTTP_STATUS.BAD_REQUEST)
  }

  const existing = await findUserByEmail(record.email)
  if (existing) {
    throw createError('An account with this email address already exists.', HTTP_STATUS.CONFLICT)
  }

  const matches = await findPatientsByEmail(record.email)
  const patient = matches.length === 1 && !matches[0].userId ? matches[0] : null
  if (!patient) {
    throw createError('This verification link can no longer be used.', HTTP_STATUS.CONFLICT)
  }

  const visitorRole = await findRoleByKey(ROLE_KEYS.VISITOR)
  if (!visitorRole) {
    throw createError('The Visitor role is not configured.', HTTP_STATUS.INTERNAL_SERVER_ERROR)
  }

  let user
  try {
    user = await prisma.$transaction(async (tx) => {
      const current = await findEmailVerificationByHash(record.tokenHash, tx)
      if (!current || current.usedAt || current.expiresAt.getTime() <= Date.now()) {
        throw createError('This verification link can no longer be used.', HTTP_STATUS.BAD_REQUEST)
      }

      const created = await createUser({
        name: record.fullName,
        email: record.email,
        phone: record.phone,
        passwordHash: record.passwordHash,
        roleId: visitorRole.id,
        status: 'PENDING',
        designation: ROLES.VISITOR,
        emailVerifiedAt: new Date(),
      }, tx)

      const linked = await linkPatientToUser(patient.id, created.id, tx)
      if (linked.count !== 1) {
        throw createError('This patient record could not be linked.', HTTP_STATUS.CONFLICT)
      }

      await markEmailVerificationUsed(record.id, tx)
      await recordAuditHistory({
        actor: knownActor(created),
        action: 'Verified patient signup',
        module: 'User Management',
        entityType: 'User',
        entityId: `USR-${created.id}`,
        description: `${created.name} verified the registered email and the account is awaiting Admin role assignment.`,
        newValues: {
          email: created.email,
          role: ROLES.VISITOR,
          status: 'PENDING',
          emailVerified: true,
          linkedPatientCode: patient.patientCode,
        },
        ip: context.ip || null,
        tx,
      })

      return created
    })
  } catch (error) {
    if (error?.code === 'P2002') {
      throw createError('This verification link can no longer be used.', HTTP_STATUS.CONFLICT)
    }
    throw error
  }

  return serializeAuthUser(user)
}

export async function login({ identifier, email, password }, context = {}) {
  const loginId = String(identifier || email || '').trim()
  const user = loginId.includes('@')
    ? await findUserByEmail(loginId.toLowerCase())
    : (await findUserByEmployeeId(loginId)) || (await findUserByEmail(loginId.toLowerCase()))

  if (!user) {
    await recordAuditLog({
      action: 'Failed sign-in',
      module: 'Authentication',
      resource: 'AUTH',
      description: 'Sign-in failed for an unrecognized email or username.',
      ip: context.ip,
      userAgent: context.userAgent,
      status: 'FAILED',
    })
    throw createError('Invalid email/username or password.', HTTP_STATUS.UNAUTHORIZED)
  }

  const passwordMatches = await comparePassword(password, user.passwordHash)
  if (!passwordMatches) {
    await recordAuditLog({
      actor: knownActor(user),
      action: 'Failed sign-in',
      module: 'Authentication',
      resource: `USR-${user.id}`,
      description: `Sign-in failed for ${user.email} because the password did not match.`,
      ip: context.ip,
      userAgent: context.userAgent,
      status: 'FAILED',
    })
    throw createError('Invalid email/username or password.', HTTP_STATUS.UNAUTHORIZED)
  }

  if (user.status !== 'ACTIVE') {
    await recordAuditLog({
      actor: knownActor(user),
      action: 'Blocked sign-in',
      module: 'Authentication',
      resource: `USR-${user.id}`,
      description: `${user.name} was denied sign-in because the account is ${user.status.toLowerCase()}.`,
      ip: context.ip,
      userAgent: context.userAgent,
      status: 'WARNING',
    })
    throw createError(statusMessage(user.status), HTTP_STATUS.FORBIDDEN, [
      { field: 'status', message: user.status },
    ])
  }

  if (user.role?.key === ROLE_KEYS.VISITOR) {
    await recordAuditLog({
      actor: knownActor(user),
      action: 'Blocked sign-in',
      module: 'Authentication',
      resource: `USR-${user.id}`,
      description: `${user.name} was denied portal access while awaiting Admin role assignment.`,
      ip: context.ip,
      userAgent: context.userAgent,
      status: 'WARNING',
    })
    throw createError(
      'Your account is awaiting Admin review and role assignment.',
      HTTP_STATUS.FORBIDDEN,
      [{ field: 'role', message: ROLE_KEYS.VISITOR }],
    )
  }

  await updateUser(user.id, { lastLoginAt: new Date() })
  await recordAuditLog({
    actor: knownActor(user),
    action: 'Signed in',
    module: 'Authentication',
    resource: `USR-${user.id}`,
    description: `${user.name} signed in as ${user.role?.name || 'an assigned user'}.`,
    ip: context.ip,
    userAgent: context.userAgent,
    status: 'SUCCESSFUL',
  })

  const authUser = serializeAuthUser({
    ...user,
    lastLoginAt: new Date(),
  })

  const token = signToken({
    sub: String(user.id),
    roleId: user.roleId,
    roleKey: user.role.key,
  })

  return {
    token,
    user: authUser,
  }
}

export async function logout(actor, context = {}) {
  await recordAuditLog({
    actor,
    action: 'Signed out',
    module: 'Authentication',
    resource: actor?.id || null,
    description: `${actor?.name || 'A user'} signed out.`,
    ip: context.ip,
    userAgent: context.userAgent,
    status: 'SUCCESSFUL',
  })
}

export async function getCurrentUser(userId) {
  const { findUserById } = await import('../repositories/userRepository.js')
  const user = await findUserById(userId)
  if (!user) {
    throw createError('Authentication required.', HTTP_STATUS.UNAUTHORIZED)
  }
  return serializeAuthUser(user)
}
