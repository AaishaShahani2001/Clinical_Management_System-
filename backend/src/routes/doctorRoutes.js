import { Router } from 'express'
import { ROLE_KEYS } from '../constants/roles.js'
import {
  createDoctorLeaveController,
  deleteDoctorLeaveController,
  getDoctorAvailabilityController,
  getDoctorAvailableSlotsController,
  getDoctorNextAvailableSlotController,
  listDoctorLeavesController,
  updateDoctorAvailabilityController,
} from '../controllers/doctorAvailabilityController.js'
import {
  createDoctorController,
  deleteDoctorController,
  getDoctorController,
  listDoctorsController,
  updateDoctorController,
  updateDoctorStatusController,
} from '../controllers/doctorController.js'
import { authenticate } from '../middleware/authenticate.js'
import { authorize } from '../middleware/authorize.js'
import { validateRequest } from '../middleware/validateRequest.js'
import {
  validateAvailableSlotsQuery,
  validateDoctorAvailabilityPayload,
  validateDoctorLeavePayload,
} from '../validators/doctorAvailabilityValidators.js'
import {
  validateDoctorListQuery,
  validateDoctorPayload,
  validateDoctorStatus,
} from '../validators/doctorValidators.js'

const router = Router()

router.use(authenticate)

router.get(
  '/',
  authorize({
    roles: [ROLE_KEYS.ADMIN, ROLE_KEYS.RECEPTIONIST, ROLE_KEYS.DOCTOR, ROLE_KEYS.BILLING, ROLE_KEYS.PATIENT],
  }),
  validateRequest(validateDoctorListQuery),
  listDoctorsController,
)

router.post(
  '/',
  authorize({
    roles: [ROLE_KEYS.ADMIN],
    permission: { moduleKey: 'admin.doctors', action: 'create' },
  }),
  validateRequest(validateDoctorPayload),
  createDoctorController,
)

router.get(
  '/:id/availability',
  authorize({
    roles: [ROLE_KEYS.ADMIN, ROLE_KEYS.RECEPTIONIST, ROLE_KEYS.DOCTOR, ROLE_KEYS.BILLING, ROLE_KEYS.PATIENT],
  }),
  getDoctorAvailabilityController,
)

router.put(
  '/:id/availability',
  authorize({
    roles: [ROLE_KEYS.ADMIN, ROLE_KEYS.DOCTOR],
  }),
  validateRequest(validateDoctorAvailabilityPayload),
  updateDoctorAvailabilityController,
)

router.get(
  '/:id/leaves',
  authorize({
    roles: [ROLE_KEYS.ADMIN, ROLE_KEYS.RECEPTIONIST, ROLE_KEYS.DOCTOR],
  }),
  listDoctorLeavesController,
)

router.post(
  '/:id/leaves',
  authorize({
    roles: [ROLE_KEYS.ADMIN, ROLE_KEYS.DOCTOR],
  }),
  validateRequest(validateDoctorLeavePayload),
  createDoctorLeaveController,
)

router.delete(
  '/:id/leaves/:leaveId',
  authorize({
    roles: [ROLE_KEYS.ADMIN, ROLE_KEYS.DOCTOR],
  }),
  deleteDoctorLeaveController,
)

router.get(
  '/:id/available-slots',
  authorize({
    roles: [ROLE_KEYS.ADMIN, ROLE_KEYS.RECEPTIONIST, ROLE_KEYS.DOCTOR, ROLE_KEYS.PATIENT],
  }),
  validateRequest(validateAvailableSlotsQuery),
  getDoctorAvailableSlotsController,
)

router.get(
  '/:id/next-available-slot',
  authorize({
    roles: [ROLE_KEYS.ADMIN, ROLE_KEYS.RECEPTIONIST, ROLE_KEYS.DOCTOR, ROLE_KEYS.PATIENT],
  }),
  validateRequest(validateAvailableSlotsQuery),
  getDoctorNextAvailableSlotController,
)

router.patch(
  '/:id/status',
  authorize({
    roles: [ROLE_KEYS.ADMIN],
    permission: { moduleKey: 'admin.doctors', action: 'edit' },
  }),
  validateRequest(validateDoctorStatus),
  updateDoctorStatusController,
)

router.get(
  '/:id',
  authorize({
    roles: [ROLE_KEYS.ADMIN, ROLE_KEYS.RECEPTIONIST, ROLE_KEYS.DOCTOR, ROLE_KEYS.BILLING, ROLE_KEYS.PATIENT],
  }),
  getDoctorController,
)

router.put(
  '/:id',
  authorize({
    roles: [ROLE_KEYS.ADMIN],
    permission: { moduleKey: 'admin.doctors', action: 'edit' },
  }),
  validateRequest(validateDoctorPayload),
  updateDoctorController,
)

router.delete(
  '/:id',
  authorize({
    roles: [ROLE_KEYS.ADMIN],
    permission: { moduleKey: 'admin.doctors', action: 'delete' },
  }),
  deleteDoctorController,
)

export default router
