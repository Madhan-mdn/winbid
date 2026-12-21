import { Router } from 'express'
import {
  cancelAuction,
  createAuction,
  getAuctionById,
  getCategoryStats,
  getRelatedAuctions,
  listAuctions,
  listMyAuctions,
  updateAuction,
} from '../controllers/auctionController.js'
import { authenticate, authorizeRoles, optionalAuthenticate } from '../middleware/auth.js'
import upload from '../middleware/upload.js'

const router = Router()

router.get('/categories', getCategoryStats)
router.get('/my', authenticate, authorizeRoles('seller', 'admin'), listMyAuctions)
router.get('/', optionalAuthenticate, listAuctions)
router.get('/:id/related', getRelatedAuctions)
router.get('/:id', getAuctionById)

router.post(
  '/',
  authenticate,
  authorizeRoles('seller', 'admin'),
  upload.array('images', 5),
  createAuction
)

router.patch(
  '/:id',
  authenticate,
  authorizeRoles('seller', 'admin'),
  updateAuction
)

router.delete(
  '/:id',
  authenticate,
  authorizeRoles('seller', 'admin'),
  cancelAuction
)

export default router