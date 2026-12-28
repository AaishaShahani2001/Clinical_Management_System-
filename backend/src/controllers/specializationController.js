import { HTTP_STATUS } from '../constants/httpStatus.js'
import {
  addSpecialization,
  changeSpecializationStatus,
  editSpecialization,
  getSpecializationRecord,
  getSpecializations,
  removeSpecialization,
} from '../services/specializationService.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { getRequestContext } from '../utils/requestContext.js'

export async function listSpecializationsController(req, res) {
  const result = await getSpecializations(req.query)
  return sendSuccess(res, {
    message: 'Specializations retrieved.',
    data: result,
  })
}

export async function getSpecializationController(req, res) {
  const specialization = await getSpecializationRecord(req.params.id)
  return sendSuccess(res, {
    message: 'Specialization retrieved.',
    data: { specialization },
  })
}

export async function createSpecializationController(req, res) {
  const specialization = await addSpecialization(req.body, req.user, getRequestContext(req))
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Specialization created.',
    data: { specialization },
  })
}

export async function updateSpecializationController(req, res) {
  const specialization = await editSpecialization(req.params.id, req.body, req.user, getRequestContext(req))
  return sendSuccess(res, {
    message: 'Specialization updated.',
    data: { specialization },
  })
}

export async function updateSpecializationStatusController(req, res) {
  const specialization = await changeSpecializationStatus(
    req.params.id,
    req.body.status,
    req.user,
    getRequestContext(req),
  )
  return sendSuccess(res, {
    message: 'Specialization status updated.',
    data: { specialization },
  })
}

export async function deleteSpecializationController(req, res) {
  const result = await removeSpecialization(req.params.id, req.user, getRequestContext(req))
  return sendSuccess(res, {
    message: 'Specialization deleted.',
    data: result,
  })
}
