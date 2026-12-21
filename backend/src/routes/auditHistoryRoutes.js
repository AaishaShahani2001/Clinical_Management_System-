import { Router } from 'express'
import {
  getAuditHistoryController,
  listAuditHistoryController,
} from '../controllers/auditHistoryController.js'
import { authenticate } from '../middleware/authenticate.js'
import { authorize } from '../middleware/authorize.js'
import { validateRequest } from '../middleware/validateRequest.js'
import { validateAuditHistoryQuery } from '../validators/auditValidators.js'
import { ROLE_KEYS } from '../constants/roles.js'

const router = Router()

router.use(authenticate, authorize({
  roles: [ROLE_KEYS.ADMIN],
  permission: { moduleKey: 'admin.audit', action: 'view' },
}))

router.get('/', validateRequest(validateAuditHistoryQuery), listAuditHistoryController)
router.get('/:id', getAuditHistoryController)

export default router
