function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500
  let message = err.message || 'Internal server error'
  let isOperational = Boolean(err.isOperational)

  // Reject disallowed CORS origins cleanly with 403
  if (err.message && err.message.startsWith('Origin not allowed by CORS:')) {
    statusCode = 403
    message = 'Request origin is not permitted.'
    isOperational = true
  }

  // Handle Sequelize validation errors (e.g., invalid email, title too short)
  if (err.name === 'SequelizeValidationError') {
    statusCode = 400
    message = err.errors.map((e) => e.message).join('. ')
    isOperational = true
  }

  // Handle duplicate unique values (e.g., email already registered)
  if (err.name === 'SequelizeUniqueConstraintError') {
    statusCode = 409
    const field = err.errors?.[0]?.path || 'field'
    message = `A record with this ${field} already exists.`
    isOperational = true
  }

  // Handle foreign key violations
  if (err.name === 'SequelizeForeignKeyConstraintError') {
    statusCode = 400
    message = 'Referenced record does not exist or cannot be removed.'
    isOperational = true
  }

  // Handle malformed JSON request bodies
  if (err.type === 'entity.parse.failed') {
    statusCode = 400
    message = 'Invalid JSON payload.'
    isOperational = true
  }

  // Handle Multer upload limit errors (file too large, too many files)
  if (err.name === 'MulterError') {
    statusCode = 400
    isOperational = true
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Each image must be 5 MB or smaller.'
    } else if (err.code === 'LIMIT_FILE_COUNT') {
      message = 'You can upload up to 5 images per auction.'
    } else {
      message = err.message
    }
  }

  const isProduction = process.env.NODE_ENV === 'production'

  // Always log unexpected/5xx errors so production hosting logs capture crashes
  if (statusCode >= 500) {
    console.error(`[Server Error] ${req.method} ${req.originalUrl}:`, err)
  }

  // Never leak raw internal error messages in production
  const responseMessage =
    isProduction && statusCode >= 500 && !isOperational
      ? 'Internal server error. Please try again later.'
      : message

  res.status(statusCode).json({
    success: false,
    message: responseMessage,
    ...(!isProduction && !isOperational ? { stack: err.stack } : {}),
  })
}

export default errorHandler
