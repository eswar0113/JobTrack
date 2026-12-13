import { Router } from 'express'
import {
  getCurrentUser,
  login,
  logout,
  register,
} from '../controllers/authController.js'
import {
  accountLoginRateLimit,
  authIpRateLimit,
} from '../middleware/authRateLimit.js'
import { requireAuth } from '../middleware/requireAuth.js'

const router = Router()

router.post('/register', authIpRateLimit, register)
router.post('/login', authIpRateLimit, accountLoginRateLimit, login)
router.post('/logout', logout)
router.get('/me', requireAuth, getCurrentUser)

export default router
