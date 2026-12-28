import { Router } from 'express'
import { ROLE_KEYS } from '../constants/roles.js'
import {
  createAppointmentController,
  getAppointmentController,
  getAppointmentScheduleController,
  listAppointmentsController,
} from '../controllers/appointmentController.js'
import { authenticate } from '../middleware/authenticate.js'
import { authorize } from '../middleware/authorize.js'
import { validateRequest } from '../middleware/validateRequest.js'
import {
  validateAppointmentCreatePayload,
  validateAppointmentListQuery,
  validateAppointmentScheduleQuery,
} from '../validators/appointmentValidators.js'

const router = Router()

router.use(authenticate)

router.get(
  '/schedule',
  authorize({
    roles: [ROLE_KEYS.ADMIN, ROLE_KEYS.RECEPTIONIST, ROLE_KEYS.DOCTOR],
  }),
  validateRequest(validateAppointmentScheduleQuery),
  getAppointmentScheduleController,
)

router.get(
  '/',
  authorize({
    roles: [ROLE_KEYS.ADMIN, ROLE_KEYS.RECEPTIONIST, ROLE_KEYS.DOCTOR, ROLE_KEYS.BILLING, ROLE_KEYS.PATIENT],
  }),
  validateRequest(validateAppointmentListQuery),
  listAppointmentsController,
)

router.post(
  '/',
  authorize({
    roles: [ROLE_KEYS.ADMIN, ROLE_KEYS.RECEPTIONIST, ROLE_KEYS.PATIENT],
  }),
  validateRequest(validateAppointmentCreatePayload),
  createAppointmentController,
)

router.get(
  '/:id',
  authorize({
    roles: [ROLE_KEYS.ADMIN, ROLE_KEYS.RECEPTIONIST, ROLE_KEYS.DOCTOR, ROLE_KEYS.BILLING, ROLE_KEYS.PATIENT],
  }),
  getAppointmentController,
)

export default router
