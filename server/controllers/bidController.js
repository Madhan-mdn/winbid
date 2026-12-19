import { Auction, AuctionImage, Bid, User } from '../models/index.js'
import { placeBidService } from '../services/bidService.js'
import AppError from '../utils/AppError.js'
import {
  emitAuctionBidUpdate,
  emitUserNotification,
} from '../sockets/socket.js'

export async function placeBid(req, res) {
  const { auctionId, amount } = req.body || {}
  const parsedAuctionId = Number(auctionId)

  if (!Number.isInteger(parsedAuctionId) || parsedAuctionId <= 0) {
    throw new AppError('A valid auctionId is required.', 400)
  }

  const result = await placeBidService({
    auctionId: parsedAuctionId,
    bidderId: req.user.id,
    amount,
  })

  // Emit real-time updates ONLY after the MySQL transaction has committed
    emitAuctionBidUpdate(result.auction.id, {
        auction: result.auction,
        bid: result.bid,
        })

    if (result.outbidNotification) {
        emitUserNotification(
            result.outbidNotification.userId,
            result.outbidNotification
        )
        }

    if (result.sellerNotification) {
        emitUserNotification(
            result.sellerNotification.userId,
            result.sellerNotification
        )
        }

  res.status(201).json({
    success: true,
    message: 'Bid placed successfully.',
    data: {
      auction: result.auction,
      bid: result.bid,
    },
  })
}

export async function getAuctionBids(req, res) {
  const auctionId = Number(req.params.auctionId)
  if (!Number.isInteger(auctionId) || auctionId <= 0) {
    throw new AppError('Invalid auctionId.', 400)
  }

  const bids = await Bid.findAll({
    where: { auctionId },
    order: [['createdAt', 'DESC']],
    include: [
      {
        model: User,
        as: 'bidder',
        attributes: ['id', 'fullName'],
      },
    ],
  })

  res.status(200).json({
    success: true,
    data: {
      bids: bids.map((bid) => ({
        ...bid.toJSON(),
        amount: Number(bid.amount),
      })),
    },
  })
}

export async function getMyBids(req, res) {
  const bids = await Bid.findAll({
    where: { bidderId: req.user.id },
    order: [['createdAt', 'DESC']],
    include: [
      {
        model: Auction,
        as: 'auction',
        attributes: [
          'id',
          'title',
          'category',
          'status',
          'startingPrice',
          'currentHighestBid',
          'minBidIncrement',
          'bidCount',
          'endTime',
          'winnerId',
        ],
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
      bids: bids.map((bid) => {
        const json = bid.toJSON()
        return {
          ...json,
          amount: Number(json.amount),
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