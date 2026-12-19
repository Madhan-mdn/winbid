import { Router } from 'express'
import {
  getAdminStats,
  getAllAuctionsAdmin,
  getAllUsers,
  removeAuctionAdmin,
  toggleUserStatus,
} from '../controllers/adminController.js'
import { authenticate, authorizeRoles } from '../middleware/auth.js'

const router = Router()

router.use(authenticate, authorizeRoles('admin'))

router.get('/stats', getAdminStats)
router.get('/users', getAllUsers)
router.patch('/users/:id/status', toggleUserStatus)
router.get('/auctions', getAllAuctionsAdmin)
router.delete('/auctions/:id', removeAuctionAdmin)

export default router