import { Router } from 'express'
import { ROLE_KEYS } from '../constants/roles.js'
import {
  createSpecializationController,
  deleteSpecializationController,
  getSpecializationController,
  listSpecializationsController,
  updateSpecializationController,
  updateSpecializationStatusController,
} from '../controllers/specializationController.js'
import { authenticate } from '../middleware/authenticate.js'
import { authorize } from '../middleware/authorize.js'
import { validateRequest } from '../middleware/validateRequest.js'
import {
  validateSpecializationListQuery,
  validateSpecializationPayload,
  validateSpecializationStatus,
} from '../validators/specializationValidators.js'

const router = Router()

router.use(authenticate)

router.get(
  '/',
  authorize({
    roles: [ROLE_KEYS.ADMIN, ROLE_KEYS.RECEPTIONIST, ROLE_KEYS.DOCTOR, ROLE_KEYS.BILLING, ROLE_KEYS.PATIENT],
  }),
  validateRequest(validateSpecializationListQuery),
  listSpecializationsController,
)

router.get(
  '/:id',
  authorize({
    roles: [ROLE_KEYS.ADMIN, ROLE_KEYS.RECEPTIONIST, ROLE_KEYS.DOCTOR, ROLE_KEYS.BILLING, ROLE_KEYS.PATIENT],
  }),
  getSpecializationController,
)

router.post(
  '/',
  authorize({
    roles: [ROLE_KEYS.ADMIN],
    permission: { moduleKey: 'admin.doctors', action: 'create' },
  }),
  validateRequest(validateSpecializationPayload),
  createSpecializationController,
)

router.put(
  '/:id',
  authorize({
    roles: [ROLE_KEYS.ADMIN],
    permission: { moduleKey: 'admin.doctors', action: 'edit' },
  }),
  validateRequest(validateSpecializationPayload),
  updateSpecializationController,
)

router.patch(
  '/:id/status',
  authorize({
    roles: [ROLE_KEYS.ADMIN],
    permission: { moduleKey: 'admin.doctors', action: 'edit' },
  }),
  validateRequest(validateSpecializationStatus),
  updateSpecializationStatusController,
)

router.delete(
  '/:id',
  authorize({
    roles: [ROLE_KEYS.ADMIN],
    permission: { moduleKey: 'admin.doctors', action: 'delete' },
  }),
  deleteSpecializationController,
)

export default router
