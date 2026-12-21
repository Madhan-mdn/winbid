import api from './api'
import { getSyncedNow, syncServerClock } from '../utils/serverClock'

const TWO_HOURS_MS = 2 * 60 * 60 * 1000

export function normalizeAuction(raw) {
  if (!raw) return null

  const nowMs = getSyncedNow()
  const endMs = raw.endTime ? new Date(raw.endTime).getTime() : 0
  const isEndingSoon =
    raw.status === 'active' && endMs > nowMs && endMs - nowMs <= TWO_HOURS_MS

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
  const { auctions, pagination, serverTime } = response.data.data
  syncServerClock(serverTime)
  return {
    auctions: auctions.map(normalizeAuction),
    pagination,
  }
}

export async function fetchMyAuctions(params = {}) {
  const response = await api.get('/auctions/my', { params })
  const { auctions, stats, pagination, serverTime } = response.data.data
  syncServerClock(serverTime)
  return {
    auctions: auctions.map(normalizeAuction),
    stats,
    pagination,
  }
}

export async function fetchAuctionById(id) {
  const response = await api.get(`/auctions/${id}`)
  const { auction, serverTime } = response.data.data
  syncServerClock(serverTime)
  return normalizeAuction(auction)
}

export async function fetchCategoryStats() {
  const response = await api.get('/auctions/categories')
  return response.data.data.categories
}

export async function fetchRelatedAuctions(id, limit = 8) {
  const response = await api.get(`/auctions/${id}/related`, { params: { limit } })
  const { auctions, serverTime } = response.data.data
  syncServerClock(serverTime)
  return auctions.map(normalizeAuction)
}

export async function createAuction(formData) {
  const response = await api.post('/auctions', formData, {
    headers: { 'Content-Type': undefined },
  })
  return normalizeAuction(response.data.data.auction)
}

export async function updateAuction(id, payload) {
  const response = await api.patch(`/auctions/${id}`, payload)
  return normalizeAuction(response.data.data.auction)
}

export async function cancelAuction(id) {
  const response = await api.delete(`/auctions/${id}`)
  return normalizeAuction(response.data.data.auction)
}
