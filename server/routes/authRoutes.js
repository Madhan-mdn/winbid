import { Router } from 'express'
import {
  changePassword,
  getMe,
  login,
  register,
  updateProfile,
} from '../controllers/authController.js'
import { authenticate } from '../middleware/auth.js'

const router = Router()

router.post('/register', register)
router.post('/login', login)
router.get('/me', authenticate, getMe)
router.patch('/me', authenticate, updateProfile)
router.patch('/password', authenticate, changePassword)

export default router