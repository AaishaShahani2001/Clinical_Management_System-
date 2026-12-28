import { Router } from 'express'
import { listPatientAppointmentsController } from '../controllers/appointmentController.js'
import {
  createPatientController,
  getPatientController,
  listPatientsController,
  updatePatientController,
  updatePatientStatusController,
} from '../controllers/patientController.js'
import { authenticate } from '../middleware/authenticate.js'
import { authorize } from '../middleware/authorize.js'
import { validateRequest } from '../middleware/validateRequest.js'
import {
  validatePatientListQuery,
  validatePatientPayload,
  validatePatientStatus,
} from '../validators/patientValidators.js'
import { ROLE_KEYS } from '../constants/roles.js'
import { HTTP_STATUS } from '../constants/httpStatus.js'
import { createError } from '../utils/appError.js'

const router = Router()

function authorizePatientDetail(req, res, next) {
  if (req.user?.roleKey === ROLE_KEYS.PATIENT) {
    return next()
  }

  return authorize({
    roles: [ROLE_KEYS.ADMIN, ROLE_KEYS.DOCTOR, ROLE_KEYS.RECEPTIONIST],
    permission: { moduleKey: 'admin.patients', action: 'view' },
  })(req, res, next)
}

function denyPatientList(req, res, next) {
  if (req.user?.roleKey === ROLE_KEYS.PATIENT) {
    return next(createError('You can only access your own records.', HTTP_STATUS.FORBIDDEN))
  }
  return next()
}

router.use(authenticate)

router.get(
  '/',
  denyPatientList,
  authorize({
    roles: [ROLE_KEYS.ADMIN, ROLE_KEYS.DOCTOR, ROLE_KEYS.RECEPTIONIST],
    permission: { moduleKey: 'admin.patients', action: 'view' },
  }),
  validateRequest(validatePatientListQuery),
  listPatientsController,
)

router.post(
  '/',
  authorize({
    roles: [ROLE_KEYS.ADMIN, ROLE_KEYS.RECEPTIONIST],
    permission: { moduleKey: 'admin.patients', action: 'create' },
  }),
  validateRequest(validatePatientPayload),
  createPatientController,
)

router.patch(
  '/:id/status',
  authorize({
    roles: [ROLE_KEYS.ADMIN, ROLE_KEYS.RECEPTIONIST],
    permission: { moduleKey: 'admin.patients', action: 'edit' },
  }),
  validateRequest(validatePatientStatus),
  updatePatientStatusController,
)

router.get('/:id', authorizePatientDetail, getPatientController)

router.put(
  '/:id',
  authorize({
    roles: [ROLE_KEYS.ADMIN, ROLE_KEYS.RECEPTIONIST],
    permission: { moduleKey: 'admin.patients', action: 'edit' },
  }),
  validateRequest(validatePatientPayload),
  updatePatientController,
)

router.get('/:id/appointments', authorizePatientDetail, listPatientAppointmentsController)

export default router
