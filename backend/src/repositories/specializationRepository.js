import prisma from '../config/database.js'

const specializationInclude = {
  _count: {
    select: {
      doctors: true,
      billingServices: true,
    },
  },
}

function db(tx) {
  return tx || prisma
}

export function findSpecializationById(id, tx) {
  return db(tx).specialization.findUnique({
    where: { id },
    include: specializationInclude,
  })
}

export function findSpecializationByName(name, tx) {
  return db(tx).specialization.findUnique({
    where: { name },
    include: specializationInclude,
  })
}

export function findSpecializationByCode(code, tx) {
  return db(tx).specialization.findUnique({
    where: { code },
    include: specializationInclude,
  })
}

export function listAllSpecializations(where = {}) {
  return prisma.specialization.findMany({
    where,
    include: specializationInclude,
    orderBy: { name: 'asc' },
  })
}

export async function listSpecializations({ where, skip, take, orderBy }) {
  const [records, total] = await prisma.$transaction([
    prisma.specialization.findMany({
      where,
      skip,
      take,
      orderBy,
      include: specializationInclude,
    }),
    prisma.specialization.count({ where }),
  ])

  return { records, total }
}

export function countSpecializations(where = {}) {
  return prisma.specialization.count({ where })
}

export function countDoctorsBySpecialization(specializationId, tx) {
  return db(tx).doctor.count({ where: { specializationId } })
}

export function createSpecialization(data, tx) {
  return db(tx).specialization.create({
    data,
    include: specializationInclude,
  })
}

export function updateSpecialization(id, data, tx) {
  return db(tx).specialization.update({
    where: { id },
    data,
    include: specializationInclude,
  })
}

export function deleteSpecialization(id, tx) {
  return db(tx).specialization.delete({
    where: { id },
  })
}
