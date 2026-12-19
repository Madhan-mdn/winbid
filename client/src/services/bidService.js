import api from './api'

export async function placeBid({ auctionId, amount }) {
  const response = await api.post('/bids', { auctionId, amount })
  return response.data.data
}

export async function fetchAuctionBids(auctionId) {
  const response = await api.get(`/bids/auction/${auctionId}`)
  return response.data.data.bids
}

export async function fetchMyBids() {
  const response = await api.get('/bids/my')
  return response.data.data.bids
}