import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import { corsOriginValidator } from './utils/cors.js'
import AppError from './utils/AppError.js'
import errorHandler from './middleware/errorHandler.js'
import authRoutes from './routes/authRoutes.js'
import auctionRoutes from './routes/auctionRoutes.js'
import bidRoutes from './routes/bidRoutes.js'
import watchlistRoutes from './routes/watchlistRoutes.js'
import notificationRoutes from './routes/notificationRoutes.js'
import adminRoutes from './routes/adminRoutes.js'

const app = express()

// Trust first reverse proxy (Railway / Render / nginx) so rate limits use real client IPs
app.set('trust proxy', 1)

// Security headers (crossOriginResourcePolicy disabled so Cloudinary images load freely)
app.use(
  helmet({
    crossOriginResourcePolicy: false,
  })
)

// Global middleware
app.use(
  cors({
    origin: corsOriginValidator,
    credentials: true,
  })
)
app.use(express.json({ limit: '1mb' }))

// Rate-limit auth endpoints to protect against brute-force attacks
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again later.',
  },
})

// Health check endpoint (also provides UTC serverTime and safe build identifier)
app.get('/api/health', (req, res) => {
  const now = new Date().toISOString()
  const commitSha =
    process.env.RAILWAY_GIT_COMMIT_SHA ||
    process.env.GIT_COMMIT_SHA ||
    null

  res.status(200).json({
    success: true,
    service: 'winbid-api',
    status: 'ok',
    environment: process.env.NODE_ENV || 'development',
    version: '1.0.0',
    commit: commitSha ? commitSha.slice(0, 7) : 'local',
    message: 'WinBid API is running',
    timestamp: now,
    serverTime: now,
  })
})

app.use('/api/auth', authLimiter, authRoutes)
app.use('/api/auctions', auctionRoutes)
app.use('/api/bids', bidRoutes)
app.use('/api/watchlists', watchlistRoutes)
app.use('/api/notifications', notificationRoutes)
app.use('/api/admin', adminRoutes)

// 404 handler forwards to centralized errorHandler
app.use((req, res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404))
})

// Centralized error-handling middleware (MUST be registered last)
app.use(errorHandler)

export default app