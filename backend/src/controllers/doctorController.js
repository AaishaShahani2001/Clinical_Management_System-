import { HTTP_STATUS } from '../constants/httpStatus.js'
import {
  changeDoctorStatus,
  getDoctorRecord,
  getDoctors,
  registerDoctor,
  removeDoctorRecord,
  updateDoctorRecord,
} from '../services/doctorService.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { getRequestContext } from '../utils/requestContext.js'

export async function listDoctorsController(req, res) {
  const result = await getDoctors(req.query, req.user)
  return sendSuccess(res, {
    message: 'Doctors retrieved.',
    data: result,
  })
}

export async function getDoctorController(req, res) {
  const doctor = await getDoctorRecord(req.params.id, req.user)
  return sendSuccess(res, {
    message: 'Doctor profile retrieved.',
    data: { doctor },
  })
}

export async function createDoctorController(req, res) {
  const doctor = await registerDoctor(req.body, req.user, getRequestContext(req))
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Doctor registered.',
    data: { doctor },
  })
}

export async function updateDoctorController(req, res) {
  const doctor = await updateDoctorRecord(req.params.id, req.body, req.user, getRequestContext(req))
  return sendSuccess(res, {
    message: 'Doctor updated.',
    data: { doctor },
  })
}

export async function updateDoctorStatusController(req, res) {
  const doctor = await changeDoctorStatus(req.params.id, req.body.status, req.user, getRequestContext(req))
  return sendSuccess(res, {
    message: 'Doctor status updated.',
    data: { doctor },
  })
}

export async function deleteDoctorController(req, res) {
  const result = await removeDoctorRecord(req.params.id, req.user, getRequestContext(req))
  return sendSuccess(res, {
    message: 'Doctor deleted.',
    data: result,
  })
}
