import 'dotenv/config'
import http from 'node:http'
import app from './app.js'
import { sequelize } from './models/index.js'
import { getIO, initSocket } from './sockets/socket.js'
import { startAuctionScheduler } from './services/auctionScheduler.js'
import { assertJwtConfig } from './utils/jwt.js'

const PORT = Number(process.env.PORT) || 5000
const server = http.createServer(app)
let schedulerTimer = null
let isShuttingDown = false

async function shutdown(signal) {
  if (isShuttingDown) return
  isShuttingDown = true
  console.log(`\nReceived ${signal}. Starting graceful shutdown...`)

  const forceExitTimer = setTimeout(() => {
    console.error('Forced shutdown after 10s timeout.')
    process.exit(1)
  }, 10000)
  forceExitTimer.unref()

  try {
    if (schedulerTimer) {
      clearInterval(schedulerTimer)
      schedulerTimer = null
    }

    const io = getIO()
    if (io) {
      await new Promise((resolve) => io.close(() => resolve()))
    }

    if (server.listening) {
      await new Promise((resolve) => server.close(() => resolve()))
    }

    await sequelize.close()
    console.log('WinBid server shut down cleanly.')
    clearTimeout(forceExitTimer)
    process.exit(0)
  } catch (error) {
    console.error('Error during graceful shutdown:', error.message)
    clearTimeout(forceExitTimer)
    process.exit(1)
  }
}

process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))
process.on('unhandledRejection', (reason) => {
  console.error('[Unhandled Rejection]', reason)
})
process.on('uncaughtException', (error) => {
  console.error('[Uncaught Exception]', error)
  shutdown('uncaughtException')
})

async function startServer() {
  try {
    assertJwtConfig()

    await sequelize.authenticate()
    console.log('MySQL connection established successfully via Sequelize.')

    // Safe non-destructive sync (creates missing tables without altering/dropping data)
    await sequelize.sync()
    console.log('All Sequelize models synchronized with database.')

    initSocket(server)
    console.log('Socket.IO real-time layer initialized.')

    schedulerTimer = startAuctionScheduler()
    console.log('Auction lifecycle scheduler started (15s interval).')

    server.listen(PORT, '0.0.0.0', () => {
      console.log(
        `WinBid server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`
      )
    })
  } catch (error) {
    console.error('Unable to start WinBid server:', error.message)
    process.exit(1)
  }
}

startServer()
