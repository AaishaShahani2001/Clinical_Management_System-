import prisma from '../config/database.js'

function client(tx) {
  return tx || prisma
}

export function createAuditHistory(data, tx) {
  return client(tx).auditHistory.create({ data })
}

export function findAuditHistoryById(id) {
  return prisma.auditHistory.findUnique({
    where: { id },
    include: {
      user: {
        select: { id: true, name: true, email: true, status: true },
      },
    },
  })
}

export async function listAuditHistory({ where, skip, take, orderBy }) {
  const [records, total] = await prisma.$transaction([
    prisma.auditHistory.findMany({
      where,
      skip,
      take,
      orderBy,
      include: {
        user: {
          select: { id: true, name: true, email: true, status: true },
        },
      },
    }),
    prisma.auditHistory.count({ where }),
  ])

  return { records, total }
}

export async function listAuditHistoryFilterOptions() {
  const [actors, roles, modules, actions] = await prisma.$transaction([
    prisma.auditHistory.findMany({ distinct: ['actorName'], select: { actorName: true }, orderBy: { actorName: 'asc' } }),
    prisma.auditHistory.findMany({ distinct: ['roleName'], select: { roleName: true }, orderBy: { roleName: 'asc' } }),
    prisma.auditHistory.findMany({ distinct: ['module'], select: { module: true }, orderBy: { module: 'asc' } }),
    prisma.auditHistory.findMany({ distinct: ['action'], select: { action: true }, orderBy: { action: 'asc' } }),
  ])

  return {
    actors: actors.map((item) => item.actorName).filter(Boolean),
    roles: roles.map((item) => item.roleName).filter(Boolean),
    modules: modules.map((item) => item.module).filter(Boolean),
    actions: actions.map((item) => item.action).filter(Boolean),
  }
}
