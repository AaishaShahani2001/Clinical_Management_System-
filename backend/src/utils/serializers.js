const STATUS_TO_CLIENT = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  PENDING: 'pending',
  SUSPENDED: 'suspended',
}

const STATUS_TO_DB = {
  active: 'ACTIVE',
  inactive: 'INACTIVE',
  pending: 'PENDING',
  suspended: 'SUSPENDED',
}

const ACTION_TO_CLIENT = {
  VIEW: 'view',
  CREATE: 'create',
  EDIT: 'edit',
  DELETE: 'delete',
}

const ACTION_TO_DB = {
  view: 'VIEW',
  create: 'CREATE',
  edit: 'EDIT',
  delete: 'DELETE',
}

export function toClientStatus(status) {
  return STATUS_TO_CLIENT[status] || String(status || '').toLowerCase()
}

export function toDbStatus(status) {
  if (!status) return null
  const normalized = String(status).trim()
  return STATUS_TO_DB[normalized.toLowerCase()] || normalized.toUpperCase()
}

export function toClientAction(action) {
  return ACTION_TO_CLIENT[action] || String(action || '').toLowerCase()
}

export function toDbAction(action) {
  if (!action) return null
  const normalized = String(action).trim()
  return ACTION_TO_DB[normalized.toLowerCase()] || normalized.toUpperCase()
}

export function formatUserId(id) {
  return `USR-${id}`
}

export function formatRoleId(id) {
  return `ROL-${String(id).padStart(3, '0')}`
}

export function formatSpecializationId(id) {
  return `SPC-${String(id).padStart(3, '0')}`
}

export function permissionsToMap(rolePermissions = []) {
  return rolePermissions.reduce((map, permission) => {
    const actions = map[permission.moduleKey] || []
    actions.push(toClientAction(permission.action))
    map[permission.moduleKey] = actions
    return map
  }, {})
}

export function serializeAuthUser(user) {
  return {
    id: formatUserId(user.id),
    numericId: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    role: user.role?.name || '',
    roleKey: user.role?.key || '',
    roleId: user.role?.id || user.roleId,
    status: toClientStatus(user.status),
    permissions: permissionsToMap(user.role?.permissions || []),
    department: user.department?.name || '',
    designation: user.designation || '',
    licenseId: user.employeeId || '',
    photo: user.photo || '',
    lastLogin: user.lastLoginAt ? user.lastLoginAt.toISOString() : '—',
    createdAt: user.createdAt ? user.createdAt.toISOString().slice(0, 10) : '',
    emailVerified: Boolean(user.emailVerifiedAt),
    linkedPatientCode: user.patientProfile?.patientCode || '',
  }
}

export function serializeUser(user) {
  return serializeAuthUser(user)
}

export function serializeRole(role) {
  return {
    id: formatRoleId(role.id),
    numericId: role.id,
    key: role.key,
    name: role.name,
    description: role.description,
    system: Boolean(role.isSystem),
    protected: Boolean(role.isProtected),
    status: toClientStatus(role.status),
    assignedUsers: role._count?.users ?? role.assignedUsers ?? 0,
    createdAt: role.createdAt ? role.createdAt.toISOString().slice(0, 10) : '',
    permissions: permissionsToMap(role.permissions || []),
  }
}
