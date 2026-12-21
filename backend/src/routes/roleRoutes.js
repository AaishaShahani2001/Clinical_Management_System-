import { Router } from 'express'
import {
  createRoleController,
  deleteRoleController,
  getRoleController,
  listPermissionsController,
  listRolesController,
  updateRoleController,
  updateRolePermissionsController,
} from '../controllers/roleController.js'
import { authenticate } from '../middleware/authenticate.js'
import { authorize } from '../middleware/authorize.js'
import { validateRequest } from '../middleware/validateRequest.js'
import { validateRolePayload, validateRolePermissions } from '../validators/roleValidators.js'
import { ROLE_KEYS } from '../constants/roles.js'

const router = Router()

router.use(authenticate, authorize({
  roles: [ROLE_KEYS.ADMIN],
  permission: { moduleKey: 'admin.roles', action: 'view' },
}))

router.get('/', listRolesController)
router.get('/permissions/catalog', listPermissionsController)
router.get('/:id', getRoleController)
router.post(
  '/',
  authorize({ roles: [ROLE_KEYS.ADMIN], permission: { moduleKey: 'admin.roles', action: 'create' } }),
  validateRequest(validateRolePayload),
  createRoleController,
)
router.put(
  '/:id',
  authorize({ roles: [ROLE_KEYS.ADMIN], permission: { moduleKey: 'admin.roles', action: 'edit' } }),
  validateRequest(validateRolePayload),
  updateRoleController,
)
router.put(
  '/:id/permissions',
  authorize({ roles: [ROLE_KEYS.ADMIN], permission: { moduleKey: 'admin.roles', action: 'edit' } }),
  validateRequest(validateRolePermissions),
  updateRolePermissionsController,
)
router.delete(
  '/:id',
  authorize({ roles: [ROLE_KEYS.ADMIN], permission: { moduleKey: 'admin.roles', action: 'delete' } }),
  deleteRoleController,
)

export default router
