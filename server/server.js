import 'dotenv/config'
import http from 'node:http'
import app from './app.js'
import sequelize from './config/database.js'

const PORT = process.env.PORT || 5000
const server = http.createServer(app)

async function startServer() {
  try {
    await sequelize.authenticate()
    console.log('MySQL connection established successfully via Sequelize.')

    server.listen(PORT, () => {
      console.log(
        `WinBid server running in ${process.env.NODE_ENV || 'development'} mode on http://localhost:${PORT}`
      )
    })
  } catch (error) {
    console.error('Unable to connect to MySQL database:', error.message)
    process.exit(1)
  }
}

startServer()