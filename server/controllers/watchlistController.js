import { Auction, AuctionImage, Watchlist } from '../models/index.js'
import AppError from '../utils/AppError.js'

export async function getMyWatchlist(req, res) {
  const items = await Watchlist.findAll({
    where: { userId: req.user.id },
    order: [['createdAt', 'DESC']],
    include: [
      {
        model: Auction,
        as: 'auction',
        include: [
          {
            model: AuctionImage,
            as: 'images',
            attributes: ['imageUrl', 'isPrimary', 'displayOrder'],
            required: false,
          },
        ],
      },
    ],
  })

  res.status(200).json({
    success: true,
    data: {
      watchlist: items.map((item) => {
        const json = item.toJSON()
        return {
          ...json,
          auction: json.auction
            ? {
                ...json.auction,
                startingPrice: Number(json.auction.startingPrice),
                currentHighestBid:
                  json.auction.currentHighestBid !== null
                    ? Number(json.auction.currentHighestBid)
                    : null,
                minBidIncrement: Number(json.auction.minBidIncrement),
              }
            : null,
        }
      }),
    },
  })
}

export async function addToWatchlist(req, res) {
  const auctionId = Number(req.params.auctionId)
  if (!Number.isInteger(auctionId) || auctionId <= 0) {
    throw new AppError('Invalid auction ID.', 400)
  }

  const auction = await Auction.findByPk(auctionId)
  if (!auction) {
    throw new AppError('Auction not found.', 404)
  }

  const [entry, created] = await Watchlist.findOrCreate({
    where: { userId: req.user.id, auctionId },
    defaults: { userId: req.user.id, auctionId },
  })

  res.status(created ? 201 : 200).json({
    success: true,
    message: created ? 'Added to watchlist.' : 'Already in watchlist.',
    data: { entry },
  })
}

export async function removeFromWatchlist(req, res) {
  const auctionId = Number(req.params.auctionId)
  if (!Number.isInteger(auctionId) || auctionId <= 0) {
    throw new AppError('Invalid auction ID.', 400)
  }

  await Watchlist.destroy({
    where: { userId: req.user.id, auctionId },
  })

  res.status(200).json({
    success: true,
    message: 'Removed from watchlist.',
  })
}