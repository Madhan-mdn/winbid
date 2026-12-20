/**
 * Parses allowed CORS origins from CLIENT_URL (supports comma-separated values)
 * and strips trailing slashes so minor formatting differences never break
 * REST requests or Socket.IO handshakes across Vercel <-> Railway domains.
 */
export function getAllowedOrigins() {
  const raw = process.env.CLIENT_URL || ''
  const parsed = raw
    .split(',')
    .map((value) => value.trim().replace(/\/+$/, ''))
    .filter(Boolean)

  if (parsed.length > 0) {
    return parsed
  }

  return process.env.NODE_ENV === 'production' ? [] : ['http://localhost:5173']
}

export function corsOriginValidator(origin, callback) {
  // Allow non-browser requests (health checks, server-to-server, curl, Postman)
  if (!origin) {
    return callback(null, true)
  }

  const normalizedOrigin = origin.replace(/\/+$/, '')
  const allowedOrigins = getAllowedOrigins()

  if (allowedOrigins.includes(normalizedOrigin)) {
    return callback(null, true)
  }

  return callback(new Error(`Origin not allowed by CORS: ${origin}`))
}
