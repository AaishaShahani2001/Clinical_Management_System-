import prisma from '../config/database.js'

const roleInclude = {
  permissions: true,
  _count: {
    select: { users: true },
  },
}

export function findRoleByKey(key) {
  return prisma.role.findFirst({
    where: { key },
    include: roleInclude,
  })
}

export function findRoleByName(name) {
  return prisma.role.findUnique({
    where: { name },
    include: roleInclude,
  })
}

export function findRoleById(id) {
  return prisma.role.findUnique({
    where: { id },
    include: roleInclude,
  })
}

export function listRoles() {
  return prisma.role.findMany({
    include: roleInclude,
    orderBy: { id: 'asc' },
  })
}

function db(tx) {
  return tx || prisma
}

export function createRole(data, tx) {
  return db(tx).role.create({
    data,
    include: roleInclude,
  })
}

export function updateRole(id, data, tx) {
  return db(tx).role.update({
    where: { id },
    data,
    include: roleInclude,
  })
}

export function deleteRole(id, tx) {
  return db(tx).role.delete({
    where: { id },
  })
}

export async function replaceRolePermissions(roleId, permissions) {
  await prisma.$transaction([
    prisma.rolePermission.deleteMany({ where: { roleId } }),
    ...(permissions.length
      ? [
          prisma.rolePermission.createMany({
            data: permissions.map((permission) => ({
              roleId,
              moduleKey: permission.moduleKey,
              action: permission.action,
            })),
          }),
        ]
      : []),
  ])

  return findRoleById(roleId)
}

export function listPermissionCatalog() {
  return prisma.rolePermission.findMany({
    distinct: ['moduleKey', 'action'],
    select: {
      moduleKey: true,
      action: true,
    },
    orderBy: [{ moduleKey: 'asc' }, { action: 'asc' }],
  })
}
