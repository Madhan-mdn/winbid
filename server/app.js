import express from 'express'
import cors from 'cors'
import AppError from './utils/AppError.js'
import errorHandler from './middleware/errorHandler.js'
import authRoutes from './routes/authRoutes.js'
import auctionRoutes from './routes/auctionRoutes.js'
import bidRoutes from './routes/bidRoutes.js'

const app = express()

// Global middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
)
app.use(express.json())

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'WinBid API is running',
    timestamp: new Date().toISOString(),
  })
})

app.use('/api/auth', authRoutes)
app.use('/api/auctions', auctionRoutes)
app.use('/api/bids', bidRoutes)

// 404 handler forwards to centralized errorHandler
app.use((req, res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404))
})

// Centralized error-handling middleware (MUST be registered last)
app.use(errorHandler)

export default app