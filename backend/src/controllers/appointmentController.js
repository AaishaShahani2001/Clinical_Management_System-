import { HTTP_STATUS } from '../constants/httpStatus.js'
import {
  createAppointmentBooking,
  getAppointmentRecord,
  getAppointmentSchedule,
  getAppointments,
  getPatientAppointmentsList,
} from '../services/appointmentService.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { getRequestContext } from '../utils/requestContext.js'

export async function createAppointmentController(req, res) {
  const appointment = await createAppointmentBooking(req.body, req.user, getRequestContext(req))
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Appointment booked successfully.',
    data: { appointment },
  })
}

export async function listAppointmentsController(req, res) {
  const result = await getAppointments(req.query, req.user)
  return sendSuccess(res, {
    message: 'Appointments retrieved.',
    data: result,
  })
}

export async function getAppointmentScheduleController(req, res) {
  const result = await getAppointmentSchedule(req.query, req.user)
  return sendSuccess(res, {
    message: 'Appointment schedule retrieved.',
    data: result,
  })
}

export async function getAppointmentController(req, res) {
  const appointment = await getAppointmentRecord(req.params.id, req.user, getRequestContext(req))
  return sendSuccess(res, {
    message: 'Appointment details retrieved.',
    data: { appointment },
  })
}

export async function listPatientAppointmentsController(req, res) {
  const appointments = await getPatientAppointmentsList(req.params.id, req.user, getRequestContext(req))
  return sendSuccess(res, {
    message: 'Patient appointments retrieved.',
    data: { appointments },
  })
}
