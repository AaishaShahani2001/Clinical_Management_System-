import prisma from '../config/database.js'

const appointmentInclude = {
  patient: {
    select: {
      id: true,
      patientCode: true,
      userId: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      gender: true,
      dateOfBirth: true,
      status: true,
    },
  },
  doctor: {
    select: {
      id: true,
      doctorCode: true,
      userId: true,
      title: true,
      consultationFee: true,
      room: true,
      slotMinutes: true,
      status: true,
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
        },
      },
      specialization: {
        select: {
          id: true,
          name: true,
          code: true,
        },
      },
    },
  },
  createdBy: {
    select: {
      id: true,
      name: true,
    },
  },
  statusHistory: {
    orderBy: { changedAt: 'asc' },
  },
  reschedules: {
    orderBy: { createdAt: 'desc' },
  },
  consultation: {
    select: {
      id: true,
      consultationCode: true,
      status: true,
      type: true,
      date: true,
    },
  },
  invoice: {
    select: {
      id: true,
      invoiceNumber: true,
      total: true,
      dueDate: true,
      visitDate: true,
      payments: {
        select: {
          id: true,
          paymentNumber: true,
          amount: true,
          method: true,
          paidAt: true,
        },
      },
    },
  },
}

function db(tx) {
  return tx || prisma
}

export function findAppointmentById(id, tx) {
  return db(tx).appointment.findUnique({
    where: { id },
    include: appointmentInclude,
  })
}

export function findAppointmentByCode(appointmentCode, tx) {
  return db(tx).appointment.findUnique({
    where: { appointmentCode },
    include: appointmentInclude,
  })
}

export async function findLatestAppointmentCode(prefix, tx) {
  const latest = await db(tx).appointment.findFirst({
    where: { appointmentCode: { startsWith: prefix } },
    orderBy: { appointmentCode: 'desc' },
    select: { appointmentCode: true },
  })
  return latest?.appointmentCode || null
}

export async function listAppointments({ where, skip, take, orderBy }) {
  const [records, total] = await prisma.$transaction([
    prisma.appointment.findMany({
      where,
      skip,
      take,
      orderBy,
      include: appointmentInclude,
    }),
    prisma.appointment.count({ where }),
  ])

  return { records, total }
}

export function findAppointmentsMany({ where, orderBy }) {
  return prisma.appointment.findMany({
    where,
    orderBy,
    include: appointmentInclude,
  })
}

export function countAppointments(where = {}) {
  return prisma.appointment.count({ where })
}

export function findPatientNonCancelledAppointmentsOnDate(patientId, date, excludeAppointmentId = null, tx) {
  return db(tx).appointment.findMany({
    where: {
      patientId,
      date,
      status: { not: 'CANCELLED' },
      ...(excludeAppointmentId ? { id: { not: excludeAppointmentId } } : {}),
    },
    select: {
      id: true,
      appointmentCode: true,
      doctorId: true,
      startTime: true,
      durationMinutes: true,
      status: true,
    },
  })
}

export function createAppointment(data, tx) {
  return db(tx).appointment.create({
    data,
    include: appointmentInclude,
  })
}

export function updateAppointment(id, data, tx) {
  return db(tx).appointment.update({
    where: { id },
    data,
    include: appointmentInclude,
  })
}

export function createAppointmentStatusHistory(data, tx) {
  return db(tx).appointmentStatusHistory.create({ data })
}

export function deleteCheckInHistoryEntries(appointmentId, tx) {
  return db(tx).appointmentStatusHistory.deleteMany({
    where: {
      appointmentId,
      status: 'CHECKED_IN',
    },
  })
}

export function createAppointmentReschedule(data, tx) {
  return db(tx).appointmentReschedule.create({ data })
}
