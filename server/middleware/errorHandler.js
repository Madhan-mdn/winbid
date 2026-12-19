function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500
  let message = err.message || 'Internal server error'

  // Handle Sequelize validation errors (e.g., invalid email, title too short)
  if (err.name === 'SequelizeValidationError') {
    statusCode = 400
    message = err.errors.map((e) => e.message).join('. ')
  }

  // Handle duplicate unique values (e.g., email already registered)
  if (err.name === 'SequelizeUniqueConstraintError') {
    statusCode = 409
    const field = err.errors?.[0]?.path || 'field'
    message = `A record with this ${field} already exists.`
  }

  // Handle foreign key violations
  if (err.name === 'SequelizeForeignKeyConstraintError') {
    statusCode = 400
    message = 'Referenced record does not exist or cannot be removed.'
  }

  // Handle malformed JSON request bodies
  if (err.type === 'entity.parse.failed') {
    statusCode = 400
    message = 'Invalid JSON payload.'
  }

    // Handle Multer upload limit errors (file too large, too many files)
  if (err.name === 'MulterError') {
    statusCode = 400
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Each image must be 5 MB or smaller.'
    } else if (err.code === 'LIMIT_FILE_COUNT') {
      message = 'You can upload up to 5 images per auction.'
    } else {
      message = err.message
    }
  }

  if (process.env.NODE_ENV === 'development' && statusCode >= 500) {
    console.error('[Server Error]', err)
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && !err.isOperational
      ? { stack: err.stack }
      : {}),
  })
}

export default errorHandler