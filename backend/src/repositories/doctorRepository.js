import prisma from '../config/database.js'

const doctorInclude = {
  user: {
    select: {
      id: true,
      employeeId: true,
      name: true,
      email: true,
      phone: true,
      photo: true,
      status: true,
    },
  },
  specialization: {
    select: {
      id: true,
      name: true,
      code: true,
      status: true,
    },
  },
  scheduleDays: {
    orderBy: { id: 'asc' },
  },
  leaves: {
    orderBy: { fromDate: 'asc' },
  },
  _count: {
    select: {
      appointments: true,
      consultations: true,
      prescriptions: true,
      invoices: true,
    },
  },
}

function db(tx) {
  return tx || prisma
}

export function findDoctorById(id, tx) {
  return db(tx).doctor.findUnique({
    where: { id },
    include: doctorInclude,
  })
}

export function findDoctorByCode(doctorCode, tx) {
  return db(tx).doctor.findUnique({
    where: { doctorCode },
    include: doctorInclude,
  })
}

export function findDoctorByUserId(userId, tx) {
  return db(tx).doctor.findUnique({
    where: { userId },
    include: doctorInclude,
  })
}

export function findDoctorByNic(nic, tx) {
  return db(tx).doctor.findUnique({
    where: { nic },
    select: { id: true, doctorCode: true, nic: true },
  })
}

export function findDoctorBySlmcNo(slmcNo, tx) {
  return db(tx).doctor.findUnique({
    where: { slmcNo },
    select: { id: true, doctorCode: true, slmcNo: true },
  })
}

export async function findLatestDoctorCode(prefix, tx) {
  const latest = await db(tx).doctor.findFirst({
    where: { doctorCode: { startsWith: prefix } },
    orderBy: { doctorCode: 'desc' },
    select: { doctorCode: true },
  })
  return latest?.doctorCode || null
}

export async function listDoctors({ where, skip, take, orderBy }) {
  const [records, total] = await prisma.$transaction([
    prisma.doctor.findMany({
      where,
      skip,
      take,
      orderBy,
      include: doctorInclude,
    }),
    prisma.doctor.count({ where }),
  ])

  return { records, total }
}

export function countDoctors(where = {}) {
  return prisma.doctor.count({ where })
}

export function createDoctor(data, tx) {
  return db(tx).doctor.create({
    data,
    include: doctorInclude,
  })
}

export function updateDoctor(id, data, tx) {
  return db(tx).doctor.update({
    where: { id },
    data,
    include: doctorInclude,
  })
}

export function deleteDoctor(id, tx) {
  return db(tx).doctor.delete({
    where: { id },
  })
}

export async function countDoctorClinicalReferences(doctorId, tx) {
  const client = db(tx)
  const [appointments, consultations, prescriptions, invoices] = await Promise.all([
    client.appointment.count({ where: { doctorId } }),
    client.consultation.count({ where: { doctorId } }),
    client.prescription.count({ where: { doctorId } }),
    client.invoice.count({ where: { doctorId } }),
  ])
  return { appointments, consultations, prescriptions, invoices }
}
