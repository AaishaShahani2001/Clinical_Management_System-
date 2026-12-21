import prisma from '../config/database.js'
import { ROLE_KEYS } from '../constants/roles.js'
import { HTTP_STATUS } from '../constants/httpStatus.js'
import { recordAdminChange, recordAuditHistory } from '../utils/auditLog.js'
import {
  countUsersByRole,
  createUser,
  deleteUser,
  findUserByEmail,
  findUserById,
  listUsers,
  updateUser,
} from '../repositories/userRepository.js'
import { findRoleById, findRoleByKey, findRoleByName } from '../repositories/roleRepository.js'
import { findPatientByUserId, findPatientsByEmail, linkPatientToUser } from '../repositories/patientRepository.js'
import { createError, parseResourceId } from '../utils/appError.js'
import { hashPassword } from '../utils/password.js'
import { serializeUser, toDbStatus } from '../utils/serializers.js'

const ASSIGNABLE_ROLE_KEYS = new Set([
  ROLE_KEYS.PATIENT,
  ROLE_KEYS.DOCTOR,
  ROLE_KEYS.RECEPTIONIST,
  ROLE_KEYS.BILLING,
])

async function resolveRole(input) {
  if (input === undefined || input === null || input === '') return null

  const raw = String(input).trim()
  const numericId = Number(raw)
  if (Number.isInteger(numericId) && numericId > 0 && String(numericId) === raw) {
    return findRoleById(numericId)
  }

  return (await findRoleByKey(raw.toLowerCase())) || (await findRoleByName(raw))
}

function publicUserSnapshot(user) {
  return {
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role?.name || '',
    status: user.status,
    designation: user.designation,
    employeeId: user.employeeId,
  }
}

function requireUserId(value) {
  const id = parseResourceId(value)
  if (!id) {
    throw createError('User not found.', HTTP_STATUS.NOT_FOUND)
  }
  return id
}

export async function getUsers() {
  const users = await listUsers()
  return users.map(serializeUser)
}

export async function getUserById(idValue) {
  const user = await findUserById(requireUserId(idValue))
  if (!user) {
    throw createError('User not found.', HTTP_STATUS.NOT_FOUND)
  }
  return serializeUser(user)
}

export async function createManagedUser(payload, actor, context = {}) {
  const email = String(payload.email || '').trim().toLowerCase()
  const existing = await findUserByEmail(email)
  if (existing) {
    throw createError('An account with this email address already exists.', HTTP_STATUS.CONFLICT)
  }

  const role = await resolveRole(payload.role || payload.roleName || payload.roleKey)
  if (!role) {
    throw createError('The selected role was not found.', HTTP_STATUS.BAD_REQUEST)
  }

  if (role.key === ROLE_KEYS.ADMIN && actor.roleKey !== ROLE_KEYS.ADMIN) {
    throw createError('You cannot assign the Admin role.', HTTP_STATUS.FORBIDDEN)
  }

  const status = toDbStatus(payload.status) || 'ACTIVE'
  const user = await createUser({
    name: String(payload.name || '').trim(),
    email,
    phone: String(payload.phone || '').trim() || null,
    passwordHash: await hashPassword(payload.password || `Temp@${Date.now()}`),
    roleId: role.id,
    status,
    employeeId: String(payload.licenseId || payload.employeeId || '').trim() || null,
    designation: String(payload.designation || '').trim() || null,
    photo: payload.photo || null,
  })

  await recordAdminChange({
    actor,
    context,
    action: 'Created user',
    module: 'User Management',
    entityType: 'User',
    entityId: `USR-${user.id}`,
    description: `${actor.name} created ${user.name} with the ${user.role?.name || 'assigned'} role.`,
    newValues: publicUserSnapshot(user),
  })

  return serializeUser(user)
}

export async function updateManagedUser(idValue, payload, actor, context = {}) {
  const id = requireUserId(idValue)
  const user = await findUserById(id)
  if (!user) {
    throw createError('User not found.', HTTP_STATUS.NOT_FOUND)
  }

  if (payload.email) {
    const email = String(payload.email).trim().toLowerCase()
    const existing = await findUserByEmail(email)
    if (existing && existing.id !== id) {
      throw createError('An account with this email address already exists.', HTTP_STATUS.CONFLICT)
    }
  }

  const data = {}
  if (payload.name !== undefined) data.name = String(payload.name).trim()
  if (payload.email !== undefined) data.email = String(payload.email).trim().toLowerCase()
  if (payload.phone !== undefined) data.phone = String(payload.phone).trim() || null
  if (payload.designation !== undefined) data.designation = String(payload.designation).trim() || null
  if (payload.licenseId !== undefined || payload.employeeId !== undefined) {
    data.employeeId = String(payload.licenseId || payload.employeeId || '').trim() || null
  }
  if (payload.photo !== undefined) data.photo = payload.photo || null

  if (payload.status) {
    data.status = toDbStatus(payload.status)
  }

  const before = publicUserSnapshot(user)
  let updated = user

  if (Object.keys(data).length > 0) {
    updated = await prisma.$transaction(async (tx) => {
      const next = await updateUser(id, data, tx)
      const statusChanged = Boolean(data.status && data.status !== user.status)
      const auditPayload = {
        actor,
        action: statusChanged ? 'Updated account status' : 'Updated user',
        module: 'User Management',
        entityType: 'User',
        entityId: `USR-${id}`,
        description: statusChanged
          ? `${actor.name} changed ${next.name} from ${user.status.toLowerCase()} to ${data.status.toLowerCase()}.`
          : `${actor.name} updated ${next.name}.`,
        oldValues: before,
        newValues: publicUserSnapshot(next),
      }
      if (statusChanged) {
        await recordAdminChange({ ...auditPayload, context, tx })
      } else {
        await recordAuditHistory({ ...auditPayload, ip: context.ip || null, tx })
      }
      return next
    })
  }

  if (payload.role || payload.roleName || payload.roleKey) {
    return assignUserRole(idValue, payload, actor, context)
  }

  return serializeUser(updated)
}

export async function assignUserRole(idValue, payload, actor, context = {}) {
  const id = requireUserId(idValue)
  const user = await findUserById(id)
  if (!user) {
    throw createError('User not found.', HTTP_STATUS.NOT_FOUND)
  }

  if (actor.numericId === id) {
    throw createError('You cannot assign or modify your own role.', HTTP_STATUS.FORBIDDEN)
  }

  const role = await resolveRole(payload.role || payload.roleName || payload.roleId || payload.roleKey)
  if (!role || role.status !== 'ACTIVE') {
    throw createError('The selected role was not found.', HTTP_STATUS.BAD_REQUEST)
  }

  if (role.key === ROLE_KEYS.VISITOR) {
    throw createError('The Visitor role cannot be assigned from User Management.', HTTP_STATUS.BAD_REQUEST)
  }

  if (role.key === ROLE_KEYS.ADMIN && actor.roleKey !== ROLE_KEYS.ADMIN) {
    throw createError('You cannot assign the Admin role.', HTTP_STATUS.FORBIDDEN)
  }

  if (user.role?.key === ROLE_KEYS.VISITOR && !ASSIGNABLE_ROLE_KEYS.has(role.key)) {
    throw createError('Visitors can only be assigned Patient, Doctor, Receptionist, or Billing Staff.', HTTP_STATUS.BAD_REQUEST)
  }

  const nextStatus = user.status === 'PENDING' && role.key !== ROLE_KEYS.VISITOR ? 'ACTIVE' : user.status
  const updated = await prisma.$transaction(async (tx) => {
    const next = await updateUser(id, {
      roleId: role.id,
      status: nextStatus,
    }, tx)
    if (role.key === ROLE_KEYS.PATIENT) {
      const alreadyLinked = await findPatientByUserId(id, tx)
      if (!alreadyLinked && next.email) {
        const matches = await findPatientsByEmail(next.email, tx)
        const linkedElsewhere = matches.find((patient) => patient.userId && patient.userId !== id)
        const unlinked = matches.filter((patient) => !patient.userId)
        if (linkedElsewhere) {
          throw createError('This patient record is already linked to another account.', HTTP_STATUS.CONFLICT)
        }
        if (unlinked.length > 1) {
          throw createError('More than one patient record uses this email. Resolve the duplicate before linking.', HTTP_STATUS.CONFLICT)
        }
        if (unlinked.length === 1) {
          const linked = await linkPatientToUser(unlinked[0].id, id, tx)
          if (linked.count !== 1) {
            throw createError('This patient record could not be linked.', HTTP_STATUS.CONFLICT)
          }
        }
      }
    }
    await recordAdminChange({
      actor,
      context,
      action: 'Assigned role',
      module: 'User Management',
      entityType: 'User',
      entityId: `USR-${id}`,
      description: `${actor.name} assigned ${role.name} to ${next.name}${nextStatus !== user.status ? ` and set the account to ${nextStatus.toLowerCase()}` : ''}.`,
      oldValues: publicUserSnapshot(user),
      newValues: publicUserSnapshot(next),
      tx,
    })
    return next
  })

  return serializeUser(updated)
}

export async function updateUserStatus(idValue, statusValue, actor, context = {}) {
  const id = requireUserId(idValue)
  const user = await findUserById(id)
  if (!user) {
    throw createError('User not found.', HTTP_STATUS.NOT_FOUND)
  }

  if (actor.numericId === id) {
    throw createError('You cannot change your own account status.', HTTP_STATUS.FORBIDDEN)
  }

  const status = toDbStatus(statusValue)
  const updated = await prisma.$transaction(async (tx) => {
    const next = await updateUser(id, { status }, tx)
    await recordAdminChange({
      actor,
      context,
      action: 'Updated account status',
      module: 'User Management',
      entityType: 'User',
      entityId: `USR-${id}`,
      description: `${actor.name} changed ${next.name} from ${user.status.toLowerCase()} to ${status.toLowerCase()}.`,
      oldValues: { status: user.status },
      newValues: { status },
      tx,
    })
    return next
  })
  return serializeUser(updated)
}

export async function removeUser(idValue, actor, context = {}) {
  const id = requireUserId(idValue)
  const user = await findUserById(id)
  if (!user) {
    throw createError('User not found.', HTTP_STATUS.NOT_FOUND)
  }

  if (actor.numericId === id) {
    throw createError('You cannot delete your own account.', HTTP_STATUS.FORBIDDEN)
  }

  if (user.role?.key === ROLE_KEYS.ADMIN) {
    const adminCount = await countUsersByRole(user.roleId)
    if (adminCount <= 1) {
      throw createError('The last Admin account cannot be deleted.', HTTP_STATUS.BAD_REQUEST)
    }
  }

  await prisma.$transaction(async (tx) => {
    await deleteUser(id, tx)
    await recordAdminChange({
      actor,
      context,
      action: 'Deleted user',
      module: 'User Management',
      entityType: 'User',
      entityId: `USR-${id}`,
      description: `${actor.name} deleted ${user.name}.`,
      oldValues: publicUserSnapshot(user),
      tx,
    })
  })
  return { id: serializeUser(user).id }
}
