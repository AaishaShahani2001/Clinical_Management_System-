import prisma from '../config/database.js'
import { ROLE_KEYS } from '../constants/roles.js'
import { HTTP_STATUS } from '../constants/httpStatus.js'
import { recordAdminChange } from '../utils/auditLog.js'
import {
  createRole,
  deleteRole,
  findRoleById,
  findRoleByName,
  listPermissionCatalog,
  listRoles,
  replaceRolePermissions,
  updateRole,
} from '../repositories/roleRepository.js'
import { countUsersByRole } from '../repositories/userRepository.js'
import { createError, parseResourceId } from '../utils/appError.js'
import { serializeRole, toClientAction, toDbAction, toDbStatus } from '../utils/serializers.js'

const PROTECTED_ADMIN_MODULES = ['admin.users', 'admin.roles']

function roleSnapshot(role) {
  return {
    name: role.name,
    description: role.description,
    status: role.status,
    permissionCount: role.permissions?.length || 0,
  }
}

function requireRoleId(value) {
  const id = parseResourceId(value)
  if (!id) {
    throw createError('Role not found.', HTTP_STATUS.NOT_FOUND)
  }
  return id
}

function flattenPermissions(permissions = {}) {
  return Object.entries(permissions).flatMap(([moduleKey, actions]) => (
    (Array.isArray(actions) ? actions : []).map((action) => ({
      moduleKey,
      action: toDbAction(action),
    }))
  )).filter((permission) => permission.moduleKey && permission.action)
}

export async function getRoles() {
  const roles = await listRoles()
  return roles.map(serializeRole)
}

export async function getRoleById(idValue) {
  const role = await findRoleById(requireRoleId(idValue))
  if (!role) {
    throw createError('Role not found.', HTTP_STATUS.NOT_FOUND)
  }
  return serializeRole(role)
}

export async function getPermissions() {
  const catalog = await listPermissionCatalog()
  return catalog.map((permission) => ({
    moduleKey: permission.moduleKey,
    action: toClientAction(permission.action),
  }))
}

export async function createManagedRole(payload, actor, context = {}) {
  const name = String(payload.name || '').trim()
  const existing = await findRoleByName(name)
  if (existing) {
    throw createError('A role with this name already exists.', HTTP_STATUS.CONFLICT)
  }

  const role = await createRole({
    key: 'custom',
    name,
    description: String(payload.description || '').trim(),
    isSystem: false,
    isProtected: false,
    status: toDbStatus(payload.status) === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
  })

  let saved = role
  if (payload.permissions) {
    saved = await replaceRolePermissions(role.id, flattenPermissions(payload.permissions))
  }

  await recordAdminChange({
    actor,
    context,
    action: 'Created role',
    module: 'Role Management',
    entityType: 'Role',
    entityId: `ROL-${String(saved.id).padStart(3, '0')}`,
    description: `${actor.name} created the ${saved.name} role.`,
    newValues: roleSnapshot(saved),
  })

  return serializeRole(saved)
}

export async function updateManagedRole(idValue, payload, actor, context = {}) {
  const id = requireRoleId(idValue)
  const role = await findRoleById(id)
  if (!role) {
    throw createError('Role not found.', HTTP_STATUS.NOT_FOUND)
  }

  if (payload.name && payload.name.trim() !== role.name) {
    if (role.isSystem) {
      throw createError('System role names cannot be changed.', HTTP_STATUS.BAD_REQUEST)
    }
    const existing = await findRoleByName(payload.name.trim())
    if (existing && existing.id !== id) {
      throw createError('A role with this name already exists.', HTTP_STATUS.CONFLICT)
    }
  }

  const data = {}
  if (!role.isSystem && payload.name !== undefined) data.name = String(payload.name).trim()
  if (payload.description !== undefined) data.description = String(payload.description).trim()
  if (!role.isProtected && payload.status !== undefined) {
    data.status = toDbStatus(payload.status) === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE'
  }

  const updated = Object.keys(data).length
    ? await prisma.$transaction(async (tx) => {
      const next = await updateRole(id, data, tx)
      await recordAdminChange({
        actor,
        context,
        action: 'Updated role',
        module: 'Role Management',
        entityType: 'Role',
        entityId: `ROL-${String(id).padStart(3, '0')}`,
        description: `${actor.name} updated the ${next.name} role.`,
        oldValues: roleSnapshot(role),
        newValues: roleSnapshot(next),
        tx,
      })
      return next
    })
    : role

  if (payload.permissions) {
    return updateRolePermissions(idValue, payload.permissions, actor, context)
  }

  return serializeRole(updated)
}

export async function updateRolePermissions(idValue, permissions, actor, context = {}) {
  const id = requireRoleId(idValue)
  const role = await findRoleById(id)
  if (!role) {
    throw createError('Role not found.', HTTP_STATUS.NOT_FOUND)
  }

  if (role.isProtected) {
    throw createError('Clinic Administrator permissions are locked.', HTTP_STATUS.FORBIDDEN)
  }

  const flattened = flattenPermissions(permissions)

  if (role.key === ROLE_KEYS.VISITOR && flattened.length > 0) {
    throw createError('The Visitor role cannot receive protected portal permissions.', HTTP_STATUS.BAD_REQUEST)
  }

  if (role.key === ROLE_KEYS.ADMIN) {
    const remaining = new Set(flattened.map((permission) => permission.moduleKey))
    const missing = PROTECTED_ADMIN_MODULES.filter((moduleKey) => !remaining.has(moduleKey))
    if (missing.length > 0) {
      throw createError('Critical Admin permissions cannot be removed.', HTTP_STATUS.BAD_REQUEST)
    }
  }

  const beforeCount = role.permissions?.length || 0
  const updated = await replaceRolePermissions(id, flattened)
  await recordAdminChange({
    actor,
    context,
    action: 'Updated role permissions',
    module: 'Role Management',
    entityType: 'Role',
    entityId: `ROL-${String(id).padStart(3, '0')}`,
    description: `${actor.name} updated permissions for ${updated.name}.`,
    oldValues: { permissionCount: beforeCount },
    newValues: { permissionCount: updated.permissions?.length || 0 },
  })
  return serializeRole(updated)
}

export async function removeRole(idValue, actor, context = {}) {
  const id = requireRoleId(idValue)
  const role = await findRoleById(id)
  if (!role) {
    throw createError('Role not found.', HTTP_STATUS.NOT_FOUND)
  }

  if (role.isSystem || role.isProtected) {
    throw createError('System roles cannot be deleted.', HTTP_STATUS.BAD_REQUEST)
  }

  const assignedUsers = await countUsersByRole(id)
  if (assignedUsers > 0) {
    throw createError('This role cannot be deleted while users are assigned to it.', HTTP_STATUS.CONFLICT)
  }

  await prisma.$transaction(async (tx) => {
    await deleteRole(id, tx)
    await recordAdminChange({
      actor,
      context,
      action: 'Deleted role',
      module: 'Role Management',
      entityType: 'Role',
      entityId: `ROL-${String(id).padStart(3, '0')}`,
      description: `${actor.name} deleted the ${role.name} role.`,
      oldValues: roleSnapshot(role),
      tx,
    })
  })
  return { id: serializeRole(role).id }
}
