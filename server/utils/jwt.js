import jwt from 'jsonwebtoken'

const JWT_ALGORITHM = 'HS256'

export function assertJwtConfig() {
  const secret = process.env.JWT_SECRET
  if (!secret) {
    throw new Error('JWT_SECRET is not configured in environment variables.')
  }
  if (process.env.NODE_ENV === 'production' && secret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long in production.')
  }
}

export function signToken(payload) {
  const secret = process.env.JWT_SECRET
  if (!secret) {
    throw new Error('JWT_SECRET is not configured in environment variables.')
  }

  return jwt.sign(payload, secret, {
    algorithm: JWT_ALGORITHM,
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  })
}

export function verifyToken(token) {
  const secret = process.env.JWT_SECRET
  if (!secret) {
    throw new Error('JWT_SECRET is not configured in environment variables.')
  }

  return jwt.verify(token, secret, {
    algorithms: [JWT_ALGORITHM],
  })
}
