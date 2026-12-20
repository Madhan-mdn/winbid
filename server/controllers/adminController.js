import { Auction, Notification, User } from '../models/index.js'
import { emitAuctionEnded, emitUserNotification } from '../sockets/socket.js'
import AppError from '../utils/AppError.js'

export async function getAdminStats(req, res) {
  const [totalUsers, totalAuctions, activeAuctions, completedAuctions] =
    await Promise.all([
      User.count(),
      Auction.count(),
      Auction.count({ where: { status: 'active' } }),
      Auction.count({ where: { status: 'completed' } }),
    ])

  res.status(200).json({
    success: true,
    data: {
      stats: {
        totalUsers,
        totalAuctions,
        activeAuctions,
        completedAuctions,
      },
    },
  })
}

export async function getAllUsers(req, res) {
  const users = await User.findAll({
    order: [['createdAt', 'DESC']],
  })

  res.status(200).json({
    success: true,
    data: { users },
  })
}

export async function toggleUserStatus(req, res) {
  const targetId = Number(req.params.id)
  if (!Number.isInteger(targetId) || targetId <= 0) {
    throw new AppError('Invalid user ID.', 400)
  }

  if (targetId === req.user.id) {
    throw new AppError('Admins cannot suspend their own account.', 400)
  }

  const user = await User.findByPk(targetId)
  if (!user) {
    throw new AppError('User not found.', 404)
  }

  user.isActive = !user.isActive
  await user.save()

  res.status(200).json({
    success: true,
    message: user.isActive ? 'User reactivated.' : 'User suspended.',
    data: { user },
  })
}

export async function getAllAuctionsAdmin(req, res) {
  const auctions = await Auction.findAll({
    order: [['createdAt', 'DESC']],
    include: [
      {
        model: User,
        as: 'seller',
        attributes: ['id', 'fullName', 'email'],
      },
      {
        model: User,
        as: 'winner',
        attributes: ['id', 'fullName', 'email'],
      },
    ],
  })

  res.status(200).json({
    success: true,
    data: {
      auctions: auctions.map((a) => {
        const json = a.toJSON()
        return {
          ...json,
          startingPrice: Number(json.startingPrice),
          currentHighestBid:
            json.currentHighestBid !== null
              ? Number(json.currentHighestBid)
              : null,
        }
      }),
    },
  })
}

export async function removeAuctionAdmin(req, res) {
  const auctionId = Number(req.params.id)
  if (!Number.isInteger(auctionId) || auctionId <= 0) {
    throw new AppError('Invalid auction ID.', 400)
  }

  const auction = await Auction.findByPk(auctionId)
  if (!auction) {
    throw new AppError('Auction not found.', 404)
  }

  if (auction.status === 'completed') {
    throw new AppError('Completed auctions cannot be cancelled.', 400)
  }

  if (auction.status === 'cancelled') {
    throw new AppError('This auction is already cancelled.', 400)
  }

  const previousStatus = auction.status
  auction.status = 'cancelled'
  await auction.save()

  const sellerNotification = await Notification.create({
    userId: auction.sellerId,
    auctionId: auction.id,
    type: 'system',
    message: `Your auction "${auction.title}" was cancelled by an administrator.`,
  })

  emitAuctionEnded(auction.id, {
    auctionId: auction.id,
    status: 'cancelled',
    winner: null,
    finalBid: null,
  })
  emitUserNotification(auction.sellerId, sellerNotification)

  res.status(200).json({
    success: true,
    message: 'Auction listing cancelled by admin.',
    data: { auction, previousStatus },
  })
}