import { User } from '../models/index.js'
import { verifyToken } from '../utils/jwt.js'
import AppError from '../utils/AppError.js'

export async function authenticate(req, res, next) {
  const authHeader = req.headers.authorization

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Authentication required. Please log in.', 401))
  }

  const token = authHeader.split(' ')[1]

  let decoded
  try {
    decoded = verifyToken(token)
  } catch {
    return next(new AppError('Invalid or expired token. Please log in again.', 401))
  }

  const user = await User.findByPk(decoded.id)

  if (!user) {
    return next(new AppError('Account associated with this token no longer exists.', 401))
  }

  if (!user.isActive) {
    return next(new AppError('Your account has been suspended.', 403))
  }

  req.user = user
  return next()
}

export async function optionalAuthenticate(req, res, next) {
  const authHeader = req.headers.authorization

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    req.user = null
    return next()
  }

  const token = authHeader.split(' ')[1]

  try {
    const decoded = verifyToken(token)
    const user = await User.findByPk(decoded.id)
    req.user = user && user.isActive ? user : null
  } catch {
    req.user = null
  }

  return next()
}

export function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401))
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError('You do not have permission to perform this action.', 403)
      )
    }

    return next()
  }
}