import 'dotenv/config'
import http from 'node:http'
import app from './app.js'
import { sequelize } from './models/index.js'
import { initSocket } from './sockets/socket.js'
import { startAuctionScheduler } from './services/auctionScheduler.js'

const PORT = process.env.PORT || 5000
const server = http.createServer(app)

async function startServer() {
  try {
    await sequelize.authenticate()
    console.log('MySQL connection established successfully via Sequelize.')

    await sequelize.sync()
    console.log('All Sequelize models synchronized with winbid_db.')

    initSocket(server)
    console.log('Socket.IO real-time layer initialized.')

    startAuctionScheduler()
    console.log('Auction lifecycle scheduler started (15s interval).')

    server.listen(PORT, () => {
      console.log(
        `WinBid server running in ${process.env.NODE_ENV || 'development'} mode on http://localhost:${PORT}`
      )
    })
  } catch (error) {
    console.error('Unable to start WinBid server:', error.message)
    process.exit(1)
  }
}

startServer()