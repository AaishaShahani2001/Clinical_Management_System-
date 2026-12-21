import { Router } from 'express'
import {
  loginController,
  logoutController,
  meController,
  signupController,
  verifyEmailController,
} from '../controllers/authController.js'
import { authenticate } from '../middleware/authenticate.js'
import { validateRequest } from '../middleware/validateRequest.js'
import { validateLogin, validateSignup, validateVerifyEmail } from '../validators/authValidators.js'

const router = Router()

router.post('/signup', validateRequest(validateSignup), signupController)
router.post('/verify-email', validateRequest(validateVerifyEmail), verifyEmailController)
router.post('/login', validateRequest(validateLogin), loginController)
router.get('/me', authenticate, meController)
router.post('/logout', authenticate, logoutController)

export default router
