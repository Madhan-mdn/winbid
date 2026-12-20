import { Op } from 'sequelize'
import { Auction, AuctionImage, Bid, User } from '../models/index.js'
import { placeBidService } from '../services/bidService.js'
import AppError from '../utils/AppError.js'
import {
  emitAuctionBidUpdate,
  emitGlobalBidActivity,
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

    // Broadcast lightweight public bid activity for homepage live feed
    // Wrapped so a secondary lookup failure never turns a committed bid into HTTP 500
    try {
      const primaryImg = await AuctionImage.findOne({
        where: { auctionId: result.auction.id },
        order: [
          ['isPrimary', 'DESC'],
          ['displayOrder', 'ASC'],
        ],
        attributes: ['imageUrl'],
      })
      const fullName = result.bid?.bidder?.fullName || 'A bidder'
      const firstName = fullName.trim().split(/\s+/)[0]
      emitGlobalBidActivity({
        id: result.bid.id,
        amount: Number(result.bid.amount),
        createdAt: result.bid.createdAt,
        bidderFirstName: firstName,
        auction: {
          id: result.auction.id,
          title: result.auction.title,
          category: result.auction.category,
          bidCount: Number(result.auction.bidCount || 0),
          status: result.auction.status,
          thumbnailUrl: primaryImg?.imageUrl || null,
        },
      })
    } catch (activityErr) {
      console.warn('Failed to broadcast global bid activity:', activityErr.message)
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

export async function getRecentActivity(req, res) {
  const limitNum = Math.min(20, Math.max(1, parseInt(req.query.limit, 10) || 10))

  const bids = await Bid.findAll({
    order: [['createdAt', 'DESC']],
    limit: limitNum,
    include: [
      {
        model: Auction,
        as: 'auction',
        where: { status: { [Op.ne]: 'cancelled' } },
        attributes: ['id', 'title', 'category', 'status', 'bidCount', 'endTime'],
        include: [
          {
            model: AuctionImage,
            as: 'images',
            attributes: ['imageUrl', 'isPrimary', 'displayOrder'],
            required: false,
          },
        ],
      },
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
      activity: bids
        .filter((bid) => bid.auction)
        .map((bid) => {
          const fullName = bid.bidder?.fullName || 'A bidder'
          const firstName = fullName.trim().split(/\s+/)[0]
          const imgs = Array.isArray(bid.auction.images) ? bid.auction.images : []
          const primary = imgs.find((i) => i.isPrimary) || imgs[0] || null
          return {
            id: bid.id,
            amount: Number(bid.amount),
            createdAt: bid.createdAt,
            bidderFirstName: firstName,
            auction: {
              id: bid.auction.id,
              title: bid.auction.title,
              category: bid.auction.category,
              status: bid.auction.status,
              bidCount: Number(bid.auction.bidCount || 0),
              endTime: bid.auction.endTime,
              thumbnailUrl: primary?.imageUrl || null,
            },
          }
        }),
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

export async function getSellerBids(req, res) {
  const bids = await Bid.findAll({
    order: [['createdAt', 'DESC']],
    limit: 50,
    include: [
      {
        model: Auction,
        as: 'auction',
        where: { sellerId: req.user.id },
        attributes: ['id', 'title', 'category', 'status', 'currentHighestBid'],
      },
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
      bids: bids.map((bid) => {
        const json = bid.toJSON()
        return {
          ...json,
          amount: Number(json.amount),
          auction: json.auction
            ? {
                ...json.auction,
                currentHighestBid:
                  json.auction.currentHighestBid !== null
                    ? Number(json.auction.currentHighestBid)
                    : null,
              }
            : null,
        }
      }),
    },
  })
}