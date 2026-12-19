import { Server } from 'socket.io'
import { verifyToken } from '../utils/jwt.js'

let ioInstance = null

export function initSocket(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      credentials: true,
    },
  })

  // Optional JWT authentication during handshake for private user notifications
  ioInstance.use((socket, next) => {
    const token = socket.handshake.auth?.token
    if (!token) {
      return next() // Guest viewers can still watch public auction rooms
    }

    try {
      const decoded = verifyToken(token)
      socket.user = { id: decoded.id, role: decoded.role }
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