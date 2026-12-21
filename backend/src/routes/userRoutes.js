import { Router } from 'express'
import {
  assignRoleController,
  createUserController,
  deleteUserController,
  getUserController,
  listUsersController,
  updateStatusController,
  updateUserController,
} from '../controllers/userController.js'
import { authenticate } from '../middleware/authenticate.js'
import { authorize } from '../middleware/authorize.js'
import { validateRequest } from '../middleware/validateRequest.js'
import {
  validateRoleAssignment,
  validateStatusUpdate,
  validateUserCreate,
  validateUserUpdate,
} from '../validators/userValidators.js'
import { ROLE_KEYS } from '../constants/roles.js'

const router = Router()

router.use(authenticate, authorize({
  roles: [ROLE_KEYS.ADMIN],
  permission: { moduleKey: 'admin.users', action: 'view' },
}))

router.get('/', listUsersController)
router.get('/:id', getUserController)
router.post(
  '/',
  authorize({ roles: [ROLE_KEYS.ADMIN], permission: { moduleKey: 'admin.users', action: 'create' } }),
  validateRequest(validateUserCreate),
  createUserController,
)
router.put(
  '/:id',
  authorize({ roles: [ROLE_KEYS.ADMIN], permission: { moduleKey: 'admin.users', action: 'edit' } }),
  validateRequest(validateUserUpdate),
  updateUserController,
)
router.patch(
  '/:id/role',
  authorize({ roles: [ROLE_KEYS.ADMIN], permission: { moduleKey: 'admin.users', action: 'edit' } }),
  validateRequest(validateRoleAssignment),
  assignRoleController,
)
router.patch(
  '/:id/status',
  authorize({ roles: [ROLE_KEYS.ADMIN], permission: { moduleKey: 'admin.users', action: 'edit' } }),
  validateRequest(validateStatusUpdate),
  updateStatusController,
)
router.delete(
  '/:id',
  authorize({ roles: [ROLE_KEYS.ADMIN], permission: { moduleKey: 'admin.users', action: 'delete' } }),
  deleteUserController,
)

export default router
