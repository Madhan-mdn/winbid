import { Router } from 'express'
import { getAuctionBids, getMyBids, placeBid } from '../controllers/bidController.js'
import { authenticate } from '../middleware/auth.js'

const router = Router()

router.post('/', authenticate, placeBid)
router.get('/my', authenticate, getMyBids)
router.get('/auction/:auctionId', getAuctionBids)

export default router