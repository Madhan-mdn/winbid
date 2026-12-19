import api from './api'

const TWO_HOURS_MS = 2 * 60 * 60 * 1000

export function normalizeAuction(raw) {
  if (!raw) return null

  const endMs = raw.endTime ? new Date(raw.endTime).getTime() : 0
  const isEndingSoon =
    raw.status === 'active' && endMs > Date.now() && endMs - Date.now() <= TWO_HOURS_MS

  const primaryImage =
    raw.images?.find((img) => img.isPrimary)?.imageUrl ||
    raw.images?.[0]?.imageUrl ||
    null

  return {
    ...raw,
    startingPrice: Number(raw.startingPrice),
    minBidIncrement: Number(raw.minBidIncrement),
    currentHighestBid:
      raw.currentHighestBid !== null && raw.currentHighestBid !== undefined
        ? Number(raw.currentHighestBid)
        : null,
    bidCount: Number(raw.bidCount || 0),
    imageUrl: primaryImage,
    displayStatus: isEndingSoon ? 'ending_soon' : raw.status,
  }
}

export async function fetchAuctions(params = {}) {
  const response = await api.get('/auctions', { params })
  const { auctions, pagination } = response.data.data
  return {
    auctions: auctions.map(normalizeAuction),
    pagination,
  }
}

export async function fetchAuctionById(id) {
  const response = await api.get(`/auctions/${id}`)
  return normalizeAuction(response.data.data.auction)
}

export async function createAuction(formData) {
  const response = await api.post('/auctions', formData, {
    headers: { 'Content-Type': undefined },
  })
  return normalizeAuction(response.data.data.auction)
}