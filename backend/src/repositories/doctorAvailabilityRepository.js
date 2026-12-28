import prisma from '../config/database.js'
import { ACTIVE_APPOINTMENT_STATUSES } from '../constants/scheduling.js'

function db(tx) {
  return tx || prisma
}

export function listScheduleDays(doctorId, tx) {
  return db(tx).doctorScheduleDay.findMany({
    where: { doctorId },
    orderBy: { id: 'asc' },
  })
}

export async function replaceDoctorSchedule(doctorId, slotMinutes, scheduleDays, tx) {
  const client = db(tx)
  await client.doctor.update({
    where: { id: doctorId },
    data: { slotMinutes },
  })

  await client.doctorScheduleDay.deleteMany({ where: { doctorId } })
  if (scheduleDays.length) {
    await client.doctorScheduleDay.createMany({
      data: scheduleDays.map((day) => ({
        doctorId,
        dayOfWeek: day.dayOfWeek,
        isWorking: Boolean(day.isWorking),
        startTime: day.isWorking ? day.startTime : null,
        endTime: day.isWorking ? day.endTime : null,
        breakStart: day.isWorking && day.breakStart ? day.breakStart : null,
        breakEnd: day.isWorking && day.breakEnd ? day.breakEnd : null,
      })),
    })
  }

  return listScheduleDays(doctorId, tx)
}

export function listDoctorLeaves(doctorId, tx) {
  return db(tx).doctorLeave.findMany({
    where: { doctorId },
    orderBy: { fromDate: 'asc' },
  })
}

export function findDoctorLeaveById(id, tx) {
  return db(tx).doctorLeave.findUnique({ where: { id } })
}

export function findOverlappingDoctorLeave(doctorId, fromDate, toDate, tx) {
  return db(tx).doctorLeave.findFirst({
    where: {
      doctorId,
      fromDate: { lte: toDate },
      toDate: { gte: fromDate },
    },
  })
}

export function createDoctorLeave(data, tx) {
  return db(tx).doctorLeave.create({ data })
}

export function deleteDoctorLeave(id, tx) {
  return db(tx).doctorLeave.delete({ where: { id } })
}

export function findDoctorActiveAppointmentsInRange(doctorId, fromDate, toDate, tx) {
  return db(tx).appointment.findMany({
    where: {
      doctorId,
      date: {
        gte: fromDate,
        ...(toDate ? { lte: toDate } : {}),
      },
      status: { in: ACTIVE_APPOINTMENT_STATUSES },
    },
    include: {
      patient: {
        select: { id: true, patientCode: true, firstName: true, lastName: true, phone: true },
      },
    },
    orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
  })
}

export function findDoctorNonCancelledAppointmentsOnDate(doctorId, date, excludeAppointmentId = null, tx) {
  return db(tx).appointment.findMany({
    where: {
      doctorId,
      date,
      status: { not: 'CANCELLED' },
      ...(excludeAppointmentId ? { id: { not: excludeAppointmentId } } : {}),
    },
    select: {
      id: true,
      appointmentCode: true,
      startTime: true,
      durationMinutes: true,
      status: true,
    },
    orderBy: { startTime: 'asc' },
  })
}

export function findDoctorNonCancelledAppointmentsInDateRange(doctorId, fromDate, toDate, excludeAppointmentId = null, tx) {
  return db(tx).appointment.findMany({
    where: {
      doctorId,
      date: { gte: fromDate, lte: toDate },
      status: { not: 'CANCELLED' },
      ...(excludeAppointmentId ? { id: { not: excludeAppointmentId } } : {}),
    },
    select: {
      id: true,
      appointmentCode: true,
      date: true,
      startTime: true,
      durationMinutes: true,
      status: true,
    },
    orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
  })
}
