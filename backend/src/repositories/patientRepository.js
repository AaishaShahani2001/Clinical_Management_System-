import prisma from '../config/database.js'

const listSelect = {
  id: true,
  patientCode: true,
  firstName: true,
  lastName: true,
  email: true,
  phone: true,
  gender: true,
  dateOfBirth: true,
  bloodGroup: true,
  address: true,
  city: true,
  postalCode: true,
  status: true,
  registeredAt: true,
}

const detailInclude = {
  emergencyContact: true,
  allergies: true,
  conditions: true,
  alerts: true,
  medications: true,
  historyEntries: true,
  registeredBy: {
    select: { id: true, name: true },
  },
  appointments: {
    orderBy: { date: 'desc' },
    take: 8,
    select: {
      appointmentCode: true,
      date: true,
      status: true,
      type: true,
      doctor: {
        select: {
          title: true,
          user: { select: { name: true } },
          specialization: { select: { name: true } },
        },
      },
    },
  },
  _count: {
    select: { consultations: true, prescriptions: true },
  },
}

function db(tx) {
  return tx || prisma
}

export function findPatientById(id, tx) {
  return db(tx).patient.findUnique({
    where: { id },
    include: detailInclude,
  })
}

export function findPatientByCode(patientCode, tx) {
  return db(tx).patient.findUnique({
    where: { patientCode },
    include: detailInclude,
  })
}

export function findPatientByUserId(userId, tx) {
  return db(tx).patient.findUnique({
    where: { userId },
    include: detailInclude,
  })
}

export function findPatientsByEmail(email, tx) {
  if (!email) return Promise.resolve([])
  return db(tx).patient.findMany({
    where: { email },
    select: { id: true, patientCode: true, userId: true, email: true },
  })
}

export function findPatientByNationalId(nationalId, tx) {
  if (!nationalId) return null
  return db(tx).patient.findUnique({
    where: { nationalId },
    select: { id: true, patientCode: true, userId: true },
  })
}

export function findDuplicatePatient({ email, phone, dateOfBirth, firstName, lastName, excludeId = null }, tx) {
  return db(tx).patient.findFirst({
    where: {
      ...(excludeId ? { id: { not: excludeId } } : {}),
      OR: [
        email ? { email } : undefined,
        phone && dateOfBirth && firstName && lastName
          ? { phone, dateOfBirth, firstName, lastName }
          : undefined,
      ].filter(Boolean),
    },
    select: { id: true, patientCode: true, email: true, phone: true },
  })
}

export async function findLatestPatientCode(prefix, tx) {
  const latest = await db(tx).patient.findFirst({
    where: { patientCode: { startsWith: prefix } },
    orderBy: { patientCode: 'desc' },
    select: { patientCode: true },
  })
  return latest?.patientCode || null
}

export async function listPatients({ where, skip, take, orderBy }) {
  const [records, total] = await prisma.$transaction([
    prisma.patient.findMany({
      where,
      skip,
      take,
      orderBy,
      select: listSelect,
    }),
    prisma.patient.count({ where }),
  ])

  return { records, total }
}

export function countPatients(where) {
  return prisma.patient.count({ where })
}

export function createPatient(data, tx) {
  return db(tx).patient.create({
    data,
    include: detailInclude,
  })
}

export function updatePatient(id, data, tx) {
  return db(tx).patient.update({
    where: { id },
    data,
    include: detailInclude,
  })
}

export function replaceEmergencyContact(patientId, data, tx) {
  if (!data) {
    return db(tx).emergencyContact.deleteMany({ where: { patientId } })
  }

  return db(tx).emergencyContact.upsert({
    where: { patientId },
    update: data,
    create: { patientId, ...data },
  })
}

export async function replaceClinicalRows(patientId, rows, tx) {
  const client = db(tx)
  await client.patientAllergy.deleteMany({ where: { patientId } })
  await client.patientCondition.deleteMany({ where: { patientId } })
  await client.patientMedication.deleteMany({ where: { patientId } })
  await client.patientAlert.deleteMany({ where: { patientId } })
  await client.medicalHistoryEntry.deleteMany({ where: { patientId } })

  if (rows.allergies.length) {
    await client.patientAllergy.createMany({
      data: rows.allergies.map((item) => ({ ...item, patientId })),
    })
  }
  if (rows.conditions.length) {
    await client.patientCondition.createMany({
      data: rows.conditions.map((item) => ({ ...item, patientId })),
    })
  }
  if (rows.medications.length) {
    await client.patientMedication.createMany({
      data: rows.medications.map((item) => ({ ...item, patientId })),
    })
  }
  if (rows.alerts.length) {
    await client.patientAlert.createMany({
      data: rows.alerts.map((item) => ({ ...item, patientId })),
    })
  }
  if (rows.historyEntries.length) {
    await client.medicalHistoryEntry.createMany({
      data: rows.historyEntries.map((item) => ({ ...item, patientId })),
    })
  }
}

export function linkUnlinkedPatientByEmail(userId, email, tx) {
  return db(tx).patient.updateMany({
    where: {
      email,
      userId: null,
    },
    data: { userId },
  })
}

export function linkPatientToUser(patientId, userId, tx) {
  return db(tx).patient.updateMany({
    where: {
      id: patientId,
      userId: null,
    },
    data: { userId },
  })
}
