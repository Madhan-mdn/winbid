import express from 'express'
import cors from 'cors'

const app = express()

// Global middleware: allow frontend origin and parse JSON request bodies
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
)
app.use(express.json())

// Health check endpoint to verify the API is running
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'WinBid API is running',
    timestamp: new Date().toISOString(),
  })
})

// Fallback handler for unknown routes (404 Not Found)
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  })
})

export default app