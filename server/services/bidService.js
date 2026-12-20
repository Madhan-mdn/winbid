import { Auction, Bid, Notification, User, sequelize } from '../models/index.js'
import AppError from '../utils/AppError.js'

const formatINR = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value))

const MAX_BID_AMOUNT = 9999999999 // Fits DECIMAL(12, 2) safely

export async function placeBidService({ auctionId, bidderId, amount }) {
  const numericAmount = Number(amount)
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    throw new AppError('Bid amount must be a positive number.', 400)
  }
  if (numericAmount > MAX_BID_AMOUNT) {
    throw new AppError('Bid amount exceeds the maximum allowed limit.', 400)
  }

  return sequelize.transaction(async (t) => {
    // Exclusive row-level lock: SELECT ... FROM auctions WHERE id = ? FOR UPDATE
    const auction = await Auction.findByPk(auctionId, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    })

    if (!auction) {
      throw new AppError('Auction not found.', 404)
    }

    const now = new Date()
    const startTime = new Date(auction.startTime)
    const endTime = new Date(auction.endTime)

    // Auto-activate if scheduled start time has already arrived
    if (auction.status === 'upcoming' && startTime <= now && endTime > now) {
      auction.status = 'active'
    }

    if (auction.status === 'cancelled') {
      throw new AppError('This auction has been cancelled.', 400)
    }

    if (auction.status === 'completed' || now >= endTime) {
      throw new AppError('This auction has already ended.', 400)
    }

    if (auction.status !== 'active') {
      throw new AppError('This auction is not open for bidding yet.', 400)
    }

    // Prevent sellers from bidding on their own auction
    if (auction.sellerId === bidderId) {
      throw new AppError('You cannot place a bid on your own auction.', 403)
    }

    const startingPrice = Number(auction.startingPrice)
    const minIncrement = Number(auction.minBidIncrement)
    const currentHighest =
      auction.currentHighestBid !== null ? Number(auction.currentHighestBid) : null

    const minRequired =
      currentHighest === null ? startingPrice : currentHighest + minIncrement

    if (numericAmount < minRequired) {
      throw new AppError(
        `Bid too low. Minimum valid bid is now ${formatINR(minRequired)}.`,
        409
      )
    }

    // Find previous highest bidder before inserting the new bid
    const previousHighestBid = await Bid.findOne({
      where: { auctionId: auction.id },
      order: [
        ['amount', 'DESC'],
        ['createdAt', 'ASC'],
      ],
      transaction: t,
    })

    // Record immutable bid
    const bid = await Bid.create(
      {
        auctionId: auction.id,
        bidderId,
        amount: numericAmount,
      },
      { transaction: t }
    )

    // Update cached auction summary atomically inside the same transaction
    auction.currentHighestBid = numericAmount
    auction.bidCount = Number(auction.bidCount) + 1
    await auction.save({ transaction: t })

    const bidder = await User.findByPk(bidderId, {
      attributes: ['id', 'fullName'],
      transaction: t,
    })

    // Create outbid notification for the previous leader (if someone else)
    let outbidNotification = null
    if (previousHighestBid && previousHighestBid.bidderId !== bidderId) {
      outbidNotification = await Notification.create(
        {
          userId: previousHighestBid.bidderId,
          auctionId: auction.id,
          type: 'outbid',
          message: `You were outbid on "${auction.title}". New highest bid: ${formatINR(numericAmount)}.`,
        },
        { transaction: t }
      )
    }

    // Notify seller of incoming bid
    const sellerNotification = await Notification.create(
      {
        userId: auction.sellerId,
        auctionId: auction.id,
        type: 'new_bid',
        message: `New bid of ${formatINR(numericAmount)} placed on "${auction.title}" by ${bidder.fullName}.`,
      },
      { transaction: t }
    )

    return {
      auction: {
        id: auction.id,
        title: auction.title,
        status: auction.status,
        currentHighestBid: Number(auction.currentHighestBid),
        minBidIncrement: Number(auction.minBidIncrement),
        bidCount: Number(auction.bidCount),
        endTime: auction.endTime,
      },
      bid: {
        id: bid.id,
        auctionId: bid.auctionId,
        bidderId: bid.bidderId,
        amount: Number(bid.amount),
        createdAt: bid.createdAt,
        bidder: {
          id: bidder.id,
          fullName: bidder.fullName,
        },
      },
      outbidNotification,
      sellerNotification,
    }
  })
}