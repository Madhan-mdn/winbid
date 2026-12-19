import { Op } from 'sequelize'
import {
  Auction,
  AuctionImage,
  Bid,
  User,
  sequelize,
} from '../models/index.js'
import { deleteImage, uploadImageBuffer } from '../services/cloudinaryService.js'
import AppError from '../utils/AppError.js'

const SORT_MAP = {
  ending_soon: [['endTime', 'ASC']],
  newest: [['createdAt', 'DESC']],
  price_low: [[sequelize.literal('COALESCE(current_highest_bid, starting_price)'), 'ASC']],
  price_high: [[sequelize.literal('COALESCE(current_highest_bid, starting_price)'), 'DESC']],
  most_bids: [['bidCount', 'DESC']],
}

function computeInitialStatus(startTime, endTime) {
  const now = new Date()
  if (now < startTime) return 'upcoming'
  if (now >= endTime) return 'completed'
  return 'active'
}

export async function listAuctions(req, res) {
  const {
    q = '',
    category = '',
    status = '',
    sort = 'ending_soon',
    sellerId = '',
    page = '1',
    limit = '12',
  } = req.query

  const where = {}

  if (status && status !== 'all') {
    where.status = status
  } else {
    where.status = { [Op.ne]: 'cancelled' }
  }

  if (category && category !== 'all') {
    where.category = category
  }

  if (sellerId) {
    const parsedSellerId = Number(sellerId)
    if (!Number.isInteger(parsedSellerId) || parsedSellerId <= 0) {
      throw new AppError('Invalid sellerId filter.', 400)
    }
    where.sellerId = parsedSellerId
  }

  const trimmedQuery = String(q).trim()
  if (trimmedQuery) {
    where[Op.or] = [
      { title: { [Op.like]: `%${trimmedQuery}%` } },
      { description: { [Op.like]: `%${trimmedQuery}%` } },
      { category: { [Op.like]: `%${trimmedQuery}%` } },
    ]
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1)
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12))
  const offset = (pageNum - 1) * limitNum
  const order = SORT_MAP[sort] || SORT_MAP.ending_soon

  const { count, rows } = await Auction.findAndCountAll({
    where,
    order,
    limit: limitNum,
    offset,
    distinct: true,
    include: [
      {
        model: AuctionImage,
        as: 'images',
        attributes: ['id', 'imageUrl', 'publicId', 'displayOrder', 'isPrimary'],
        required: false,
      },
      {
        model: User,
        as: 'seller',
        attributes: ['id', 'fullName'],
      },
    ],
  })

  // Ensure each auction's images are sorted by displayOrder
  const auctions = rows.map((auction) => {
    const json = auction.toJSON()
    if (Array.isArray(json.images)) {
      json.images.sort((a, b) => a.displayOrder - b.displayOrder)
    }
    return json
  })

  res.status(200).json({
    success: true,
    data: {
      auctions,
      pagination: {
        total: count,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(count / limitNum),
      },
    },
  })
}

export async function getAuctionById(req, res) {
  const auctionId = Number(req.params.id)
  if (!Number.isInteger(auctionId) || auctionId <= 0) {
    throw new AppError('Invalid auction ID.', 400)
  }

  const auction = await Auction.findByPk(auctionId, {
    include: [
      {
        model: AuctionImage,
        as: 'images',
        attributes: ['id', 'imageUrl', 'publicId', 'displayOrder', 'isPrimary'],
      },
      {
        model: User,
        as: 'seller',
        attributes: ['id', 'fullName'],
      },
      {
        model: User,
        as: 'winner',
        attributes: ['id', 'fullName'],
      },
      {
        model: Bid,
        as: 'bids',
        attributes: ['id', 'amount', 'bidderId', 'createdAt'],
        include: [
          {
            model: User,
            as: 'bidder',
            attributes: ['id', 'fullName'],
          },
        ],
      },
    ],
    order: [
      [{ model: AuctionImage, as: 'images' }, 'displayOrder', 'ASC'],
      [{ model: Bid, as: 'bids' }, 'createdAt', 'DESC'],
    ],
  })

  if (!auction) {
    throw new AppError('Auction not found.', 404)
  }

  res.status(200).json({
    success: true,
    data: { auction },
  })
}

export async function createAuction(req, res) {
  const {
    title,
    description,
    category,
    itemCondition,
    startingPrice,
    minBidIncrement,
    startTime,
    endTime,
  } = req.body || {}

  if (!title || String(title).trim().length < 10 || String(title).trim().length > 120) {
    throw new AppError('Title must be between 10 and 120 characters.', 400)
  }

  if (!description || String(description).trim().length < 20) {
    throw new AppError('Description must be at least 20 characters.', 400)
  }

  if (!category || !String(category).trim()) {
    throw new AppError('Category is required.', 400)
  }

  if (!itemCondition || !String(itemCondition).trim()) {
    throw new AppError('Item condition is required.', 400)
  }

  const parsedStartPrice = Number(startingPrice)
  if (!Number.isFinite(parsedStartPrice) || parsedStartPrice < 500) {
    throw new AppError('Starting price must be at least ₹500.', 400)
  }

  const parsedIncrement = Number(minBidIncrement)
  if (!Number.isFinite(parsedIncrement) || parsedIncrement < 100) {
    throw new AppError('Minimum bid increment must be at least ₹100.', 400)
  }

  const parsedStartTime = new Date(startTime)
  const parsedEndTime = new Date(endTime)

  if (Number.isNaN(parsedStartTime.getTime()) || Number.isNaN(parsedEndTime.getTime())) {
    throw new AppError('Valid startTime and endTime dates are required.', 400)
  }

  if (parsedEndTime <= parsedStartTime) {
    throw new AppError('Auction end time must be after start time.', 400)
  }

  if (parsedEndTime <= new Date()) {
    throw new AppError('Auction end time must be in the future.', 400)
  }

  // Upload images to Cloudinary BEFORE opening the database transaction
  const files = Array.isArray(req.files) ? req.files : []
  const uploadedImages =
    files.length > 0
      ? await Promise.all(files.map((file) => uploadImageBuffer(file.buffer)))
      : []

  let createdAuction
  try {
    createdAuction = await sequelize.transaction(async (t) => {
      const auction = await Auction.create(
        {
          sellerId: req.user.id,
          title: String(title).trim(),
          description: String(description).trim(),
          category: String(category).trim(),
          itemCondition: String(itemCondition).trim(),
          startingPrice: parsedStartPrice,
          minBidIncrement: parsedIncrement,
          startTime: parsedStartTime,
          endTime: parsedEndTime,
          status: computeInitialStatus(parsedStartTime, parsedEndTime),
        },
        { transaction: t }
      )

      if (uploadedImages.length > 0) {
        await AuctionImage.bulkCreate(
          uploadedImages.map((img, index) => ({
            auctionId: auction.id,
            imageUrl: img.imageUrl,
            publicId: img.publicId,
            displayOrder: index,
            isPrimary: index === 0,
          })),
          { transaction: t }
        )
      }

      return Auction.findByPk(auction.id, {
        include: [
          {
            model: AuctionImage,
            as: 'images',
            attributes: ['id', 'imageUrl', 'publicId', 'displayOrder', 'isPrimary'],
          },
          {
            model: User,
            as: 'seller',
            attributes: ['id', 'fullName'],
          },
        ],
        order: [[{ model: AuctionImage, as: 'images' }, 'displayOrder', 'ASC']],
        transaction: t,
      })
    })
  } catch (error) {
    // Clean up orphaned Cloudinary uploads if DB save failed
    await Promise.all(uploadedImages.map((img) => deleteImage(img.publicId)))
    throw error
  }

  res.status(201).json({
    success: true,
    message: 'Auction created successfully.',
    data: { auction: createdAuction },
  })
}

export async function updateAuction(req, res) {
  const auctionId = Number(req.params.id)
  if (!Number.isInteger(auctionId) || auctionId <= 0) {
    throw new AppError('Invalid auction ID.', 400)
  }

  const auction = await Auction.findByPk(auctionId)
  if (!auction) {
    throw new AppError('Auction not found.', 404)
  }

  const isOwner = auction.sellerId === req.user.id
  const isAdmin = req.user.role === 'admin'
  if (!isOwner && !isAdmin) {
    throw new AppError('You can only edit your own auctions.', 403)
  }

  if (['completed', 'cancelled'].includes(auction.status)) {
    throw new AppError('Completed or cancelled auctions cannot be edited.', 400)
  }

  const {
    title,
    description,
    category,
    itemCondition,
    startingPrice,
    minBidIncrement,
    startTime,
    endTime,
  } = req.body || {}

  // Lock pricing & schedule once bidding has started
  const hasLockedFieldChanges =
    startingPrice !== undefined ||
    minBidIncrement !== undefined ||
    startTime !== undefined ||
    endTime !== undefined

  if (auction.bidCount > 0 && hasLockedFieldChanges) {
    throw new AppError(
      'Starting price, bid increment, and schedule are locked after the first bid.',
      400
    )
  }

  if (title !== undefined) auction.title = String(title).trim()
  if (description !== undefined) auction.description = String(description).trim()
  if (category !== undefined) auction.category = String(category).trim()
  if (itemCondition !== undefined) auction.itemCondition = String(itemCondition).trim()
  if (startingPrice !== undefined) auction.startingPrice = Number(startingPrice)
  if (minBidIncrement !== undefined) auction.minBidIncrement = Number(minBidIncrement)
  if (startTime !== undefined) auction.startTime = new Date(startTime)
  if (endTime !== undefined) auction.endTime = new Date(endTime)

  await auction.save()

  res.status(200).json({
    success: true,
    message: 'Auction updated successfully.',
    data: { auction },
  })
}

export async function cancelAuction(req, res) {
  const auctionId = Number(req.params.id)
  if (!Number.isInteger(auctionId) || auctionId <= 0) {
    throw new AppError('Invalid auction ID.', 400)
  }

  const auction = await Auction.findByPk(auctionId)
  if (!auction) {
    throw new AppError('Auction not found.', 404)
  }

  const isOwner = auction.sellerId === req.user.id
  const isAdmin = req.user.role === 'admin'
  if (!isOwner && !isAdmin) {
    throw new AppError('You can only cancel your own auctions.', 403)
  }

  if (!isAdmin && auction.bidCount > 0) {
    throw new AppError(
      'Auctions with active bids cannot be cancelled by the seller.',
      400
    )
  }

  auction.status = 'cancelled'
  await auction.save()

  res.status(200).json({
    success: true,
    message: 'Auction cancelled successfully.',
    data: { auction },
  })
}