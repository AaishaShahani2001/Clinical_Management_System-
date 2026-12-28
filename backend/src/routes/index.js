import { Router } from 'express'
import { MESSAGES } from '../constants/messages.js'
import { sendSuccess } from '../utils/apiResponse.js'
import auditHistoryRoutes from './auditHistoryRoutes.js'
import auditLogRoutes from './auditLogRoutes.js'
import appointmentRoutes from './appointmentRoutes.js'
import authRoutes from './authRoutes.js'
import doctorRoutes from './doctorRoutes.js'
import patientRoutes from './patientRoutes.js'
import permissionRoutes from './permissionRoutes.js'
import roleRoutes from './roleRoutes.js'
import specializationRoutes from './specializationRoutes.js'
import userRoutes from './userRoutes.js'

const router = Router()

router.get('/health', (req, res) => {
  return sendSuccess(res, {
    message: MESSAGES.SERVER_RUNNING,
    data: {
      status: 'ok',
    },
  })
})

router.use('/auth', authRoutes)
router.use('/users', userRoutes)
router.use('/roles', roleRoutes)
router.use('/permissions', permissionRoutes)
router.use('/patients', patientRoutes)
router.use('/specializations', specializationRoutes)
router.use('/doctors', doctorRoutes)
router.use('/appointments', appointmentRoutes)
router.use('/audit-history', auditHistoryRoutes)
router.use('/audit-logs', auditLogRoutes)

export default router
