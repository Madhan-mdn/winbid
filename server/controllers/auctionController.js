import { Op } from 'sequelize'
import {
  Auction,
  AuctionImage,
  Bid,
  User,
  sequelize,
} from '../models/index.js'
import { deleteImage, uploadImageBuffer } from '../services/cloudinaryService.js'
import { emitAdminAuctionCreated, emitAdminAuctionEnded, emitAuctionEnded } from '../sockets/socket.js'
import AppError from '../utils/AppError.js'
import { normalizeAuctionStatusFilter } from '../utils/auctionStatus.js'

const SORT_MAP = {
  ending_soon: [['endTime', 'ASC']],
  newest: [['createdAt', 'DESC']],
  price_low: [
    [
      sequelize.fn(
        'COALESCE',
        sequelize.col('Auction.current_highest_bid'),
        sequelize.col('Auction.starting_price')
      ),
      'ASC',
    ],
  ],
  price_high: [
    [
      sequelize.fn(
        'COALESCE',
        sequelize.col('Auction.current_highest_bid'),
        sequelize.col('Auction.starting_price')
      ),
      'DESC',
    ],
  ],
  most_bids: [['bidCount', 'DESC']],
}

function computeInitialStatus(startTime, endTime) {
  const now = new Date()
  if (now < startTime) return 'upcoming'
  if (now >= endTime) return 'completed'
  return 'active'
}

export async function getCategoryStats(req, res) {
  const rows = await Auction.findAll({
    where: { status: { [Op.ne]: 'cancelled' } },
    attributes: [
      'category',
      [sequelize.fn('COUNT', sequelize.col('id')), 'totalLots'],
      [
        sequelize.fn(
          'SUM',
          sequelize.literal("CASE WHEN status = 'active' THEN 1 ELSE 0 END")
        ),
        'activeLots',
      ],
      [
        sequelize.fn(
          'SUM',
          sequelize.literal("CASE WHEN status = 'upcoming' THEN 1 ELSE 0 END")
        ),
        'upcomingLots',
      ],
      [
        sequelize.fn(
          'MIN',
          sequelize.literal('COALESCE(current_highest_bid, starting_price)')
        ),
        'minPrice',
      ],
      [
        sequelize.fn(
          'MAX',
          sequelize.literal('COALESCE(current_highest_bid, starting_price)')
        ),
        'maxPrice',
      ],
    ],
    group: ['category'],
    raw: true,
  })

  res.status(200).json({
    success: true,
    data: {
      categories: rows.map((row) => ({
        category: row.category,
        totalLots: Number(row.totalLots || 0),
        activeLots: Number(row.activeLots || 0),
        upcomingLots: Number(row.upcomingLots || 0),
        minPrice: row.minPrice !== null ? Number(row.minPrice) : 0,
        maxPrice: row.maxPrice !== null ? Number(row.maxPrice) : 0,
      })),
    },
  })
}

const AUCTION_LIST_INCLUDES = [
  {
    model: AuctionImage,
    as: 'images',
    attributes: ['id', 'imageUrl', 'displayOrder', 'isPrimary'],
    separate: true,
    order: [['displayOrder', 'ASC']],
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
]

function formatAuctionRows(rows) {
  return rows.map((auction) => {
    const json = auction.toJSON()
    if (Array.isArray(json.images)) {
      json.images.sort((a, b) => a.displayOrder - b.displayOrder)
    }
    return json
  })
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

  const normalizedStatus = normalizeAuctionStatusFilter(status)

  if (category && category !== 'all') {
    where.category = category
  }

  let parsedSellerId = null
  if (sellerId !== '' && sellerId !== undefined) {
    parsedSellerId = Number(sellerId)
    if (!Number.isInteger(parsedSellerId) || parsedSellerId <= 0) {
      throw new AppError('Invalid sellerId filter.', 400)
    }
    where.sellerId = parsedSellerId
  }

  if (normalizedStatus === 'cancelled') {
    if (!req.user) {
      throw new AppError('Authentication required to view cancelled auctions.', 401)
    }
    if (req.user.role !== 'admin') {
      if (parsedSellerId !== null && parsedSellerId !== req.user.id) {
        throw new AppError(
          'You are not authorized to view another seller\'s cancelled auctions.',
          403
        )
      }
      where.sellerId = req.user.id
    }
    where.status = 'cancelled'
  } else if (normalizedStatus) {
    where.status = normalizedStatus
  } else {
    where.status = { [Op.ne]: 'cancelled' }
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
    include: AUCTION_LIST_INCLUDES,
  })

  const auctions = formatAuctionRows(rows)

  res.status(200).json({
    success: true,
    data: {
      auctions,
      serverTime: new Date().toISOString(),
      pagination: {
        total: count,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(count / limitNum),
      },
    },
  })
}

export async function listMyAuctions(req, res) {
  const {
    q = '',
    status = 'all',
    sort = 'newest',
    page = '1',
    limit = '50',
  } = req.query

  const sellerId = req.user.id
  const where = { sellerId }

  const normalizedStatus = normalizeAuctionStatusFilter(status)
  if (normalizedStatus) {
    where.status = normalizedStatus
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
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 50))
  const offset = (pageNum - 1) * limitNum
  const order = SORT_MAP[sort] || SORT_MAP.newest

  const [{ count, rows }, allSellerRows] = await Promise.all([
    Auction.findAndCountAll({
      where,
      order,
      limit: limitNum,
      offset,
      distinct: true,
      include: AUCTION_LIST_INCLUDES,
    }),
    Auction.findAll({
      where: { sellerId },
      attributes: ['status', 'bidCount', 'currentHighestBid'],
      raw: true,
    }),
  ])

  const stats = allSellerRows.reduce(
    (acc, row) => {
      acc.totalListings += 1
      acc.totalBids += Number(row.bidCount || 0)
      if (row.status === 'active') acc.liveCount += 1
      else if (row.status === 'upcoming') acc.upcomingCount += 1
      else if (row.status === 'completed') {
        acc.completedCount += 1
        if (row.currentHighestBid !== null && row.currentHighestBid !== undefined) {
          acc.completedSales += Number(row.currentHighestBid)
        }
      } else if (row.status === 'cancelled') {
        acc.cancelledCount += 1
      }
      return acc
    },
    {
      totalListings: 0,
      liveCount: 0,
      upcomingCount: 0,
      completedCount: 0,
      cancelledCount: 0,
      totalBids: 0,
      completedSales: 0,
    }
  )

  res.status(200).json({
    success: true,
    data: {
      auctions: formatAuctionRows(rows),
      stats,
      serverTime: new Date().toISOString(),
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
        attributes: ['id', 'imageUrl', 'displayOrder', 'isPrimary'],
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
    data: { auction, serverTime: new Date().toISOString() },
  })
}

export async function getRelatedAuctions(req, res) {
  const auctionId = Number(req.params.id)
  if (!Number.isInteger(auctionId) || auctionId <= 0) {
    throw new AppError('Invalid auction ID.', 400)
  }

  const limitNum = Math.min(12, Math.max(1, parseInt(req.query.limit, 10) || 8))
  const current = await Auction.findByPk(auctionId)
  if (!current) {
    throw new AppError('Auction not found.', 404)
  }

  const currentPrice = Number(current.currentHighestBid ?? current.startingPrice)
  const keywords = String(current.title || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4)

  const candidates = await Auction.findAll({
    where: {
      id: { [Op.ne]: auctionId },
      status: 'active',
      endTime: { [Op.gt]: new Date() },
    },
    include: [
      {
        model: AuctionImage,
        as: 'images',
        attributes: ['id', 'imageUrl', 'displayOrder', 'isPrimary'],
        required: false,
      },
      {
        model: User,
        as: 'seller',
        attributes: ['id', 'fullName'],
      },
    ],
  })

  // Rank candidates: same category > keyword overlap > closest price range > ending soon
  const scored = candidates.map((item) => {
    const json = item.toJSON()
    if (Array.isArray(json.images)) {
      json.images.sort((a, b) => a.displayOrder - b.displayOrder)
    }

    let score = 0
    if (json.category === current.category) score += 100

    const haystack = `${json.title} ${json.description}`.toLowerCase()
    for (const word of keywords) {
      if (haystack.includes(word)) score += 12
    }

    const candidatePrice = Number(json.currentHighestBid ?? json.startingPrice)
    const priceDiffRatio =
      currentPrice > 0 ? Math.abs(candidatePrice - currentPrice) / currentPrice : 1
    if (priceDiffRatio <= 0.35) score += 25
    else if (priceDiffRatio <= 0.75) score += 12

    return { json, score, endMs: new Date(json.endTime).getTime() }
  })

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score
    return a.endMs - b.endMs
  })

  res.status(200).json({
    success: true,
    data: {
      auctions: scored.slice(0, limitNum).map((entry) => entry.json),
      serverTime: new Date().toISOString(),
    },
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

  // Notify connected admins only after MySQL transaction commits
  const json = createdAuction.toJSON()
  emitAdminAuctionCreated({
    ...json,
    startingPrice: Number(json.startingPrice),
    minBidIncrement: Number(json.minBidIncrement),
    currentHighestBid:
      json.currentHighestBid !== null ? Number(json.currentHighestBid) : null,
    images: Array.isArray(json.images)
      ? json.images.map(({ id, imageUrl, displayOrder, isPrimary }) => ({
          id,
          imageUrl,
          displayOrder,
          isPrimary,
        }))
      : [],
  })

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

  if (title !== undefined) {
    const trimmedTitle = String(title).trim()
    if (trimmedTitle.length < 10 || trimmedTitle.length > 120) {
      throw new AppError('Title must be between 10 and 120 characters.', 400)
    }
    auction.title = trimmedTitle
  }

  if (description !== undefined) {
    const trimmedDesc = String(description).trim()
    if (trimmedDesc.length < 20) {
      throw new AppError('Description must be at least 20 characters.', 400)
    }
    auction.description = trimmedDesc
  }

  if (category !== undefined) {
    const trimmedCategory = String(category).trim()
    if (!trimmedCategory) {
      throw new AppError('Category is required.', 400)
    }
    auction.category = trimmedCategory
  }

  if (itemCondition !== undefined) {
    const trimmedCondition = String(itemCondition).trim()
    if (!trimmedCondition) {
      throw new AppError('Item condition is required.', 400)
    }
    auction.itemCondition = trimmedCondition
  }

  if (startingPrice !== undefined) {
    const parsedStartPrice = Number(startingPrice)
    if (!Number.isFinite(parsedStartPrice) || parsedStartPrice < 500) {
      throw new AppError('Starting price must be at least ₹500.', 400)
    }
    auction.startingPrice = parsedStartPrice
  }

  if (minBidIncrement !== undefined) {
    const parsedIncrement = Number(minBidIncrement)
    if (!Number.isFinite(parsedIncrement) || parsedIncrement < 100) {
      throw new AppError('Minimum bid increment must be at least ₹100.', 400)
    }
    auction.minBidIncrement = parsedIncrement
  }

  if (startTime !== undefined || endTime !== undefined) {
    const nextStart = startTime !== undefined ? new Date(startTime) : new Date(auction.startTime)
    const nextEnd = endTime !== undefined ? new Date(endTime) : new Date(auction.endTime)

    if (Number.isNaN(nextStart.getTime()) || Number.isNaN(nextEnd.getTime())) {
      throw new AppError('Valid startTime and endTime dates are required.', 400)
    }
    if (nextEnd <= nextStart) {
      throw new AppError('Auction end time must be after start time.', 400)
    }
    if (nextEnd <= new Date()) {
      throw new AppError('Auction end time must be in the future.', 400)
    }

    auction.startTime = nextStart
    auction.endTime = nextEnd
    auction.status = computeInitialStatus(nextStart, nextEnd)
  }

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

  if (auction.status === 'completed') {
    throw new AppError('Completed auctions cannot be cancelled.', 400)
  }

  if (auction.status === 'cancelled') {
    throw new AppError('This auction is already cancelled.', 400)
  }

  if (!isAdmin && auction.bidCount > 0) {
    throw new AppError(
      'Auctions with active bids cannot be cancelled by the seller.',
      400
    )
  }

  auction.status = 'cancelled'
  await auction.save()

  const endedPayload = {
    auctionId: auction.id,
    status: 'cancelled',
    winner: null,
    finalBid: null,
  }
  emitAuctionEnded(auction.id, endedPayload)
  emitAdminAuctionEnded(endedPayload)

  res.status(200).json({
    success: true,
    message: 'Auction cancelled successfully.',
    data: { auction },
  })
}