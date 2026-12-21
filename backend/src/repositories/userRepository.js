import prisma from '../config/database.js'

const userInclude = {
  role: {
    include: {
      permissions: true,
    },
  },
  department: true,
  patientProfile: true,
  doctorProfile: true,
}

export function findUserByEmail(email, tx) {
  return db(tx).user.findUnique({
    where: { email },
    include: userInclude,
  })
}

export function findUserByEmployeeId(employeeId) {
  return prisma.user.findUnique({
    where: { employeeId },
    include: userInclude,
  })
}

export function findUserById(id) {
  return prisma.user.findUnique({
    where: { id },
    include: userInclude,
  })
}

export function listUsers() {
  return prisma.user.findMany({
    include: userInclude,
    orderBy: { createdAt: 'desc' },
  })
}

function db(tx) {
  return tx || prisma
}

export function createUser(data, tx) {
  return db(tx).user.create({
    data,
    include: userInclude,
  })
}

export function updateUser(id, data, tx) {
  return db(tx).user.update({
    where: { id },
    data,
    include: userInclude,
  })
}

export function deleteUser(id, tx) {
  return db(tx).user.delete({
    where: { id },
  })
}

export function countUsersByRole(roleId) {
  return prisma.user.count({
    where: { roleId },
  })
}
