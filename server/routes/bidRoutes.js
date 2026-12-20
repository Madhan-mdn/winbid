import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import {
  getAuctionBids,
  getMyBids,
  getRecentActivity,
  getSellerBids,
  placeBid,
} from '../controllers/bidController.js'
import { authenticate, authorizeRoles } from '../middleware/auth.js'

const router = Router()

const bidLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many bid attempts. Please wait a moment and try again.',
  },
})

router.post('/', authenticate, bidLimiter, placeBid)
router.get('/recent', getRecentActivity)
router.get('/my', authenticate, getMyBids)
router.get('/seller', authenticate, authorizeRoles('seller', 'admin'), getSellerBids)
router.get('/auction/:auctionId', getAuctionBids)

export default router