import { Router } from 'express'
import {
  getAuditLogController,
  listAuditLogsController,
} from '../controllers/auditLogController.js'
import { authenticate } from '../middleware/authenticate.js'
import { authorize } from '../middleware/authorize.js'
import { validateRequest } from '../middleware/validateRequest.js'
import { validateAuditLogQuery } from '../validators/auditValidators.js'
import { ROLE_KEYS } from '../constants/roles.js'

const router = Router()

router.use(authenticate, authorize({
  roles: [ROLE_KEYS.ADMIN],
  permission: { moduleKey: 'admin.audit', action: 'view' },
}))

router.get('/', validateRequest(validateAuditLogQuery), listAuditLogsController)
router.get('/:id', getAuditLogController)

export default router
