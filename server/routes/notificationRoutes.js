import { Router } from 'express'
import {
  getMyNotifications,
  markAllAsRead,
  markAsRead,
} from '../controllers/notificationController.js'
import { authenticate } from '../middleware/auth.js'

const router = Router()

router.use(authenticate)

router.get('/', getMyNotifications)
router.patch('/read-all', markAllAsRead)
router.patch('/:id/read', markAsRead)

export default router