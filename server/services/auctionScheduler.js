import { Op } from 'sequelize'
import { Auction, Bid, Notification, User, sequelize } from '../models/index.js'
import { emitAdminAuctionEnded, emitAuctionEnded, emitUserNotification } from '../sockets/socket.js'

const CHECK_INTERVAL_MS = 15 * 1000

export async function processAuctionLifecycle() {
  const now = new Date()

  // 1. Activate upcoming auctions whose start time has arrived
  await Auction.update(
    { status: 'active' },
    {
      where: {
        status: 'upcoming',
        startTime: { [Op.lte]: now },
        endTime: { [Op.gt]: now },
      },
    }
  )

  // 2. Find active auctions whose end time has passed
  const expiredAuctions = await Auction.findAll({
    where: {
      status: 'active',
      endTime: { [Op.lte]: now },
    },
    attributes: ['id'],
  })

  for (const { id } of expiredAuctions) {
    try {
      const result = await sequelize.transaction(async (t) => {
        const auction = await Auction.findByPk(id, {
          transaction: t,
          lock: t.LOCK.UPDATE,
        })

        if (!auction || auction.status !== 'active' || new Date(auction.endTime) > new Date()) {
          return null
        }

        const highestBid = await Bid.findOne({
          where: { auctionId: auction.id },
          order: [
            ['amount', 'DESC'],
            ['createdAt', 'ASC'],
          ],
          include: [{ model: User, as: 'bidder', attributes: ['id', 'fullName'] }],
          transaction: t,
        })

        auction.status = 'completed'
        auction.winnerId = highestBid ? highestBid.bidderId : null
        await auction.save({ transaction: t })

        let winnerNotification = null
        if (highestBid) {
          winnerNotification = await Notification.create(
            {
              userId: highestBid.bidderId,
              auctionId: auction.id,
              type: 'auction_won',
              message: `Congratulations! You won "${auction.title}".`,
            },
            { transaction: t }
          )
        }

        const sellerNotification = await Notification.create(
          {
            userId: auction.sellerId,
            auctionId: auction.id,
            type: 'auction_ended',
            message: highestBid
              ? `Your auction "${auction.title}" ended! Winner: ${highestBid.bidder.fullName}.`
              : `Your auction "${auction.title}" ended with no bids.`,
          },
          { transaction: t }
        )

        return {
          auctionId: auction.id,
          sellerId: auction.sellerId,
          winner: highestBid
            ? { id: highestBid.bidder.id, fullName: highestBid.bidder.fullName }
            : null,
          finalBid: highestBid ? Number(highestBid.amount) : null,
          winnerNotification,
          sellerNotification,
        }
      })

      // Emit real-time events ONLY after DB transaction commits
      if (result) {
        const endedPayload = {
          auctionId: result.auctionId,
          status: 'completed',
          winner: result.winner,
          finalBid: result.finalBid,
        }
        emitAuctionEnded(result.auctionId, endedPayload)
        emitAdminAuctionEnded(endedPayload)

        if (result.winner && result.winnerNotification) {
          emitUserNotification(result.winner.id, result.winnerNotification)
        }
        emitUserNotification(result.sellerId, result.sellerNotification)
      }
    } catch (error) {
      console.error(`Failed to close expired auction #${id}:`, error.message)
    }
  }
}

export function startAuctionScheduler() {
  // Run once shortly after boot, then repeat every 15 seconds
  processAuctionLifecycle().catch((err) =>
    console.error('Initial auction scheduler error:', err.message)
  )

  return setInterval(() => {
    processAuctionLifecycle().catch((err) =>
      console.error('Auction scheduler error:', err.message)
    )
  }, CHECK_INTERVAL_MS)
}