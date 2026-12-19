import { Router } from 'express'
import {
  addToWatchlist,
  getMyWatchlist,
  removeFromWatchlist,
} from '../controllers/watchlistController.js'
import { authenticate } from '../middleware/auth.js'

const router = Router()

router.use(authenticate)

router.get('/', getMyWatchlist)
router.post('/:auctionId', addToWatchlist)
router.delete('/:auctionId', removeFromWatchlist)

export default router