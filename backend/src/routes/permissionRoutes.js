import { Router } from 'express'
import { listPermissionsController } from '../controllers/roleController.js'
import { authenticate } from '../middleware/authenticate.js'
import { authorize } from '../middleware/authorize.js'
import { ROLE_KEYS } from '../constants/roles.js'

const router = Router()

router.get(
  '/',
  authenticate,
  authorize({
    roles: [ROLE_KEYS.ADMIN],
    permission: { moduleKey: 'admin.roles', action: 'view' },
  }),
  listPermissionsController,
)

export default router
