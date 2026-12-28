import { HTTP_STATUS } from '../constants/httpStatus.js'
import {
  addDoctorLeave,
  getDoctorAvailability,
  getDoctorAvailableSlots,
  getDoctorLeavesList,
  getDoctorNextAvailableSlot,
  removeDoctorLeave,
  updateDoctorAvailability,
} from '../services/doctorAvailabilityService.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { getRequestContext } from '../utils/requestContext.js'

export async function getDoctorAvailabilityController(req, res) {
  const availability = await getDoctorAvailability(req.params.id)
  return sendSuccess(res, {
    message: 'Doctor availability retrieved.',
    data: { availability },
  })
}

export async function updateDoctorAvailabilityController(req, res) {
  const result = await updateDoctorAvailability(req.params.id, req.body, req.user, getRequestContext(req))
  return sendSuccess(res, {
    message: 'Doctor availability updated.',
    data: result,
  })
}

export async function listDoctorLeavesController(req, res) {
  const leaves = await getDoctorLeavesList(req.params.id)
  return sendSuccess(res, {
    message: 'Doctor leaves retrieved.',
    data: { leaves },
  })
}

export async function createDoctorLeaveController(req, res) {
  const result = await addDoctorLeave(req.params.id, req.body, req.user, getRequestContext(req))
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Doctor leave added.',
    data: result,
  })
}

export async function deleteDoctorLeaveController(req, res) {
  const result = await removeDoctorLeave(req.params.id, req.params.leaveId, req.user, getRequestContext(req))
  return sendSuccess(res, {
    message: 'Doctor leave removed.',
    data: result,
  })
}

export async function getDoctorAvailableSlotsController(req, res) {
  const result = await getDoctorAvailableSlots(req.params.id, req.query)
  return sendSuccess(res, {
    message: 'Available time slots retrieved.',
    data: result,
  })
}

export async function getDoctorNextAvailableSlotController(req, res) {
  const result = await getDoctorNextAvailableSlot(req.params.id, req.query)
  return sendSuccess(res, {
    message: 'Next available slot retrieved.',
    data: result,
  })
}
