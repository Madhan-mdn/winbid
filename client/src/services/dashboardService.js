import api from './api'

export async function fetchMyWatchlist() {
  const response = await api.get('/watchlists')
  return response.data.data.watchlist
}

export async function addToWatchlist(auctionId) {
  const response = await api.post(`/watchlists/${auctionId}`)
  return response.data
}

export async function removeFromWatchlist(auctionId) {
  const response = await api.delete(`/watchlists/${auctionId}`)
  return response.data
}

export async function fetchMyNotifications() {
  const response = await api.get('/notifications')
  return response.data.data
}

export async function markNotificationRead(id) {
  const response = await api.patch(`/notifications/${id}/read`)
  return response.data.data.notification
}

export async function markAllNotificationsRead() {
  const response = await api.patch('/notifications/read-all')
  return response.data
}

export async function fetchAdminStats() {
  const response = await api.get('/admin/stats')
  return response.data.data.stats
}

export async function fetchAdminUsers() {
  const response = await api.get('/admin/users')
  return response.data.data.users
}

export async function toggleAdminUserStatus(userId) {
  const response = await api.patch(`/admin/users/${userId}/status`)
  return response.data.data.user
}

export async function fetchAdminAuctions() {
  const response = await api.get('/admin/auctions')
  return response.data.data.auctions
}

export async function cancelAdminAuction(auctionId) {
  const response = await api.delete(`/admin/auctions/${auctionId}`)
  return response.data.data.auction
}