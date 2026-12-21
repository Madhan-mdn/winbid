import AppError from './AppError.js'

export const VALID_AUCTION_STATUSES = Object.freeze([
  'upcoming',
  'active',
  'completed',
  'cancelled',
])

const VALID_STATUS_SET = new Set(VALID_AUCTION_STATUSES)

const STATUS_ALIASES = Object.freeze({
  live: 'active',
})

/**
 * Normalizes and validates an incoming auction status query parameter.
 * Maps UI alias "live" to canonical DB status "active" and rejects any
 * unknown status string with a 400 AppError.
 */
export function normalizeAuctionStatusFilter(rawStatus) {
  if (rawStatus === undefined || rawStatus === null) return null

  const normalized = String(rawStatus).trim().toLowerCase()
  if (!normalized || normalized === 'all') return null

  const mapped = STATUS_ALIASES[normalized] || normalized
  if (!VALID_STATUS_SET.has(mapped)) {
    throw new AppError('Invalid status filter.', 400)
  }

  return mapped
}
