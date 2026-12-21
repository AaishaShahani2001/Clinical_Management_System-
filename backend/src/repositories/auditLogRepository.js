import prisma from '../config/database.js'

function client(tx) {
  return tx || prisma
}

export function createAuditLog(data, tx) {
  return client(tx).auditLog.create({ data })
}

export function findAuditLogById(id) {
  return prisma.auditLog.findUnique({
    where: { id },
    include: {
      actor: {
        select: { id: true, name: true, email: true, status: true },
      },
    },
  })
}

export async function listAuditLogs({ where, skip, take, orderBy }) {
  const [records, total] = await prisma.$transaction([
    prisma.auditLog.findMany({
      where,
      skip,
      take,
      orderBy,
      include: {
        actor: {
          select: { id: true, name: true, email: true, status: true },
        },
      },
    }),
    prisma.auditLog.count({ where }),
  ])

  return { records, total }
}

export async function listAuditLogFilterOptions() {
  const [actors, roles, modules, actions] = await prisma.$transaction([
    prisma.auditLog.findMany({ distinct: ['actorName'], select: { actorName: true }, orderBy: { actorName: 'asc' } }),
    prisma.auditLog.findMany({ distinct: ['roleName'], select: { roleName: true }, orderBy: { roleName: 'asc' } }),
    prisma.auditLog.findMany({ distinct: ['module'], select: { module: true }, orderBy: { module: 'asc' } }),
    prisma.auditLog.findMany({ distinct: ['action'], select: { action: true }, orderBy: { action: 'asc' } }),
  ])

  return {
    actors: actors.map((item) => item.actorName).filter(Boolean),
    roles: roles.map((item) => item.roleName).filter(Boolean),
    modules: modules.map((item) => item.module).filter(Boolean),
    actions: actions.map((item) => item.action).filter(Boolean),
  }
}
