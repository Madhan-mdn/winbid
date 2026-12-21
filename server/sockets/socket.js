import { Server } from 'socket.io'
import { User } from '../models/index.js'
import { corsOriginValidator } from '../utils/cors.js'
import { verifyToken } from '../utils/jwt.js'

let ioInstance = null

export function initSocket(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: corsOriginValidator,
      credentials: true,
    },
  })

  // Optional JWT authentication during handshake for private user notifications
  ioInstance.use(async (socket, next) => {
    const token = socket.handshake.auth?.token
    if (!token) {
      return next() // Guest viewers can still watch public auction rooms
    }

    try {
      const decoded = verifyToken(token)
      const user = await User.findByPk(decoded.id, {
        attributes: ['id', 'role', 'isActive'],
      })
      if (user && user.isActive) {
        socket.user = { id: user.id, role: user.role }
      } else {
        socket.user = null
      }
    } catch {
      socket.user = null
    }

    return next()
  })

  ioInstance.on('connection', (socket) => {
    // Join authenticated user into their private notification room
    if (socket.user?.id) {
      socket.join(`user_${socket.user.id}`)
    }

    // Join verified active admins into the real-time admin dashboard room
    if (socket.user?.role === 'admin') {
      socket.join('admins')
    }

    socket.on('join:auction', (auctionId) => {
      const id = Number(auctionId)
      if (Number.isInteger(id) && id > 0) {
        socket.join(`auction_${id}`)
      }
    })

    socket.on('leave:auction', (auctionId) => {
      const id = Number(auctionId)
      if (Number.isInteger(id) && id > 0) {
        socket.leave(`auction_${id}`)
      }
    })
  })

  return ioInstance
}

export function getIO() {
  return ioInstance
}

export function emitAuctionBidUpdate(auctionId, payload) {
  if (!ioInstance) return
  ioInstance.to(`auction_${auctionId}`).emit('bid:new', payload)
}

export function emitAuctionEnded(auctionId, payload) {
  if (!ioInstance) return
  ioInstance.to(`auction_${auctionId}`).emit('auction:ended', payload)
}

export function emitUserNotification(userId, notification) {
  if (!ioInstance || !userId || !notification) return
  ioInstance.to(`user_${userId}`).emit('notification:new', notification)
}

export function emitGlobalBidActivity(payload) {
  if (!ioInstance || !payload) return
  ioInstance.emit('activity:bid', payload)
}

export function emitAdminAuctionCreated(auction) {
  if (!ioInstance || !auction) return
  ioInstance.to('admins').emit('auction:created', auction)
}

export function emitAdminAuctionEnded(payload) {
  if (!ioInstance || !payload) return
  ioInstance.to('admins').emit('auction:ended', payload)
}