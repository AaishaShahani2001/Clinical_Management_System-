import { sendSuccess } from '../utils/apiResponse.js'
import {
  getPatientRecord,
  getPatients,
  registerPatient,
  updatePatientRecord,
  updatePatientStatus,
} from '../services/patientService.js'
import { HTTP_STATUS } from '../constants/httpStatus.js'
import { getRequestContext } from '../utils/requestContext.js'

export async function listPatientsController(req, res) {
  const result = await getPatients(req.query)
  return sendSuccess(res, {
    message: 'Patients retrieved.',
    data: result,
  })
}

export async function getPatientController(req, res) {
  const patient = await getPatientRecord(req.params.id, req.user, getRequestContext(req))
  return sendSuccess(res, {
    message: 'Patient record retrieved.',
    data: { patient },
  })
}

export async function createPatientController(req, res) {
  const patient = await registerPatient(req.body, req.user, getRequestContext(req))
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Patient registered.',
    data: { patient },
  })
}

export async function updatePatientController(req, res) {
  const patient = await updatePatientRecord(req.params.id, req.body, req.user, getRequestContext(req))
  return sendSuccess(res, {
    message: 'Patient updated.',
    data: { patient },
  })
}

export async function updatePatientStatusController(req, res) {
  const patient = await updatePatientStatus(req.params.id, req.body.status, req.user, getRequestContext(req))
  return sendSuccess(res, {
    message: 'Patient status updated.',
    data: { patient },
  })
}
