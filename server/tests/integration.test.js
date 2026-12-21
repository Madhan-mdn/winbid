import 'dotenv/config'
import assert from 'node:assert/strict'
import { Op } from 'sequelize'
import { io } from '../../client/node_modules/socket.io-client/build/esm/index.js'
import {
  Auction,
  AuctionImage,
  Bid,
  Notification,
  User,
  Watchlist,
  sequelize,
} from '../models/index.js'
import { deleteImage } from '../services/cloudinaryService.js'

const BASE_URL = 'http://localhost:5000'
const API_URL = `${BASE_URL}/api`
const RUN_ID = `test_${Date.now()}`

const createdUserIds = []
const createdAuctionIds = []
const createdCloudinaryIds = []
const sockets = []

let passed = 0
function pass(label) {
  passed += 1
  console.log(`PASS  ${label}`)
}

async function apiRequest(path, { method = 'GET', token, body, isFormData = false } = {}) {
  const headers = {}
  if (token) headers.Authorization = `Bearer ${token}`
  if (body && !isFormData) headers['Content-Type'] = 'application/json'

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
  })

  const data = await response.json().catch(() => ({}))
  return { status: response.status, data }
}

function connectTestSocket(token) {
  return new Promise((resolve, reject) => {
    const socket = io(BASE_URL, {
      auth: token ? { token } : undefined,
      transports: ['websocket', 'polling'],
      reconnection: false,
    })
    sockets.push(socket)
    const timer = setTimeout(() => reject(new Error('Socket connect timeout')), 5000)
    socket.once('connect', () => {
      clearTimeout(timer)
      resolve(socket)
    })
    socket.once('connect_error', (err) => {
      clearTimeout(timer)
      reject(err)
    })
  })
}

function waitForEvent(socket, eventName, timeoutMs = 10000, predicate = () => true) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(eventName, handler)
      reject(new Error(`Timed out waiting for socket event "${eventName}"`))
    }, timeoutMs)
    const handler = (payload) => {
      if (!predicate(payload)) return
      clearTimeout(timer)
      socket.off(eventName, handler)
      resolve(payload)
    }
    socket.on(eventName, handler)
  })
}

// Minimal valid 1x1 PNG buffer for real Cloudinary upload verification
function tinyPngBlob() {
  const base64 =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
  return new Blob([Buffer.from(base64, 'base64')], { type: 'image/png' })
}

async function run() {
  console.log(`\nRunning WinBid local integration suite (${RUN_ID})...\n`)

  await sequelize.authenticate()

  // 1. Health & Category stats
  const health = await apiRequest('/health')
  assert.equal(health.status, 200)
  assert.equal(health.data.success, true)
  assert.equal(health.data.service, 'winbid-api')
  assert.equal(health.data.status, 'ok')
  assert.ok(health.data.environment)
  assert.ok(health.data.version)
  assert.ok(health.data.commit)
  assert.ok(health.data.serverTime, 'health should return serverTime')
  pass('GET /api/health returns 200 with serverTime and build metadata')

  const cats = await apiRequest('/auctions/categories')
  assert.equal(cats.status, 200)
  assert.ok(Array.isArray(cats.data.data.categories))
  pass('GET /api/auctions/categories returns 200 array')

  // 2. Authentication & Security
  const sellerEmail = `${RUN_ID}_seller@winbid.local`
  const buyer1Email = `${RUN_ID}_buyer1@winbid.local`
  const buyer2Email = `${RUN_ID}_buyer2@winbid.local`
  const adminEmail = `${RUN_ID}_admin@winbid.local`
  const password = 'TestPassword123!'

  const badRoleRes = await apiRequest('/auth/register', {
    method: 'POST',
    body: {
      fullName: 'Bad Role User',
      email: `${RUN_ID}_badrole@winbid.local`,
      password,
      role: 'admin',
    },
  })
  assert.equal(badRoleRes.status, 400)
  pass('POST /api/auth/register rejects public admin role (400)')

  const sellerReg = await apiRequest('/auth/register', {
    method: 'POST',
    body: { fullName: 'Test Seller', email: sellerEmail, password, role: 'seller' },
  })
  assert.equal(sellerReg.status, 201)
  assert.equal(sellerReg.data.data.user.passwordHash, undefined)
  const seller = sellerReg.data.data.user
  const sellerToken = sellerReg.data.data.token
  createdUserIds.push(seller.id)
  pass('POST /api/auth/register creates seller without leaking passwordHash (201)')

  const dupRes = await apiRequest('/auth/register', {
    method: 'POST',
    body: { fullName: 'Dup Seller', email: sellerEmail, password, role: 'seller' },
  })
  assert.equal(dupRes.status, 409)
  pass('POST /api/auth/register rejects duplicate email (409)')

  const buyer1Reg = await apiRequest('/auth/register', {
    method: 'POST',
    body: { fullName: 'Test Buyer One', email: buyer1Email, password, role: 'buyer' },
  })
  assert.equal(buyer1Reg.status, 201)
  const buyer1 = buyer1Reg.data.data.user
  const buyer1Token = buyer1Reg.data.data.token
  createdUserIds.push(buyer1.id)

  const buyer2Reg = await apiRequest('/auth/register', {
    method: 'POST',
    body: { fullName: 'Test Buyer Two', email: buyer2Email, password, role: 'buyer' },
  })
  assert.equal(buyer2Reg.status, 201)
  const buyer2 = buyer2Reg.data.data.user
  const buyer2Token = buyer2Reg.data.data.token
  createdUserIds.push(buyer2.id)

  const adminReg = await apiRequest('/auth/register', {
    method: 'POST',
    body: { fullName: 'Test Admin', email: adminEmail, password, role: 'buyer' },
  })
  assert.equal(adminReg.status, 201)
  const admin = adminReg.data.data.user
  createdUserIds.push(admin.id)
  // Promote temporary test account to admin strictly inside winbid_db for RBAC verification
  await User.update({ role: 'admin' }, { where: { id: admin.id } })
  const adminLogin = await apiRequest('/auth/login', {
    method: 'POST',
    body: { email: adminEmail, password },
  })
  assert.equal(adminLogin.status, 200)
  assert.equal(adminLogin.data.data.user.role, 'admin')
  assert.equal(adminLogin.data.data.user.passwordHash, undefined)
  const adminToken = adminLogin.data.data.token
  pass('Admin login returns role=admin without passwordHash (200)')

  const badLogin = await apiRequest('/auth/login', {
    method: 'POST',
    body: { email: sellerEmail, password: 'WrongPassword!' },
  })
  assert.equal(badLogin.status, 401)
  pass('POST /api/auth/login rejects invalid password (401)')

  const noTokenMe = await apiRequest('/auth/me')
  assert.equal(noTokenMe.status, 401)
  const okMe = await apiRequest('/auth/me', { token: buyer1Token })
  assert.equal(okMe.status, 200)
  assert.equal(okMe.data.data.user.email, buyer1Email)
  assert.equal(okMe.data.data.user.passwordHash, undefined)
  pass('GET /api/auth/me enforces JWT (401 without, 200 with)')

  // 3. RBAC Checks
  const buyerCreateAttempt = await apiRequest('/auctions', {
    method: 'POST',
    token: buyer1Token,
    body: { title: 'Blocked Buyer Auction' },
  })
  assert.equal(buyerCreateAttempt.status, 403)

  const buyerAdminStats = await apiRequest('/admin/stats', { token: buyer1Token })
  assert.equal(buyerAdminStats.status, 403)

  const buyerSellerBids = await apiRequest('/bids/seller', { token: buyer1Token })
  assert.equal(buyerSellerBids.status, 403)
  pass('Buyer blocked (403) from seller/admin endpoints')

  const adminSelfSuspend = await apiRequest(`/admin/users/${admin.id}/status`, {
    method: 'PATCH',
    token: adminToken,
  })
  assert.equal(adminSelfSuspend.status, 400)
  pass('Admin self-suspension prevented (400)')

  // Temporarily suspend buyer2 and verify JWT is rejected, then reactivate
  const suspendRes = await apiRequest(`/admin/users/${buyer2.id}/status`, {
    method: 'PATCH',
    token: adminToken,
  })
  assert.equal(suspendRes.status, 200)
  assert.equal(suspendRes.data.data.user.isActive, false)
  const suspendedMe = await apiRequest('/auth/me', { token: buyer2Token })
  assert.equal(suspendedMe.status, 403)
  const reactivateRes = await apiRequest(`/admin/users/${buyer2.id}/status`, {
    method: 'PATCH',
    token: adminToken,
  })
  assert.equal(reactivateRes.status, 200)
  assert.equal(reactivateRes.data.data.user.isActive, true)
  pass('Suspended user JWT rejected (403) and restored after reactivation')

  // 4. Auction CRUD + Real Cloudinary Upload
  const now = Date.now()
  const activeForm = new FormData()
  activeForm.append('title', `${RUN_ID} Active Test Camera Body`)
  activeForm.append(
    'description',
    'Integration test camera listing with valid Cloudinary image upload.'
  )
  activeForm.append('category', 'Cameras & Optics')
  activeForm.append('itemCondition', 'Like New')
  activeForm.append('startingPrice', '10000')
  activeForm.append('minBidIncrement', '500')
  activeForm.append('startTime', new Date(now - 60_000).toISOString())
  activeForm.append('endTime', new Date(now + 3600_000).toISOString())
  activeForm.append('images', tinyPngBlob(), 'test-pixel.png')

  const createActive = await apiRequest('/auctions', {
    method: 'POST',
    token: sellerToken,
    body: activeForm,
    isFormData: true,
  })
  assert.equal(createActive.status, 201)
  const activeAuction = createActive.data.data.auction
  createdAuctionIds.push(activeAuction.id)
  assert.equal(activeAuction.images.length, 1)
  createdCloudinaryIds.push(activeAuction.images[0].publicId)
  pass('POST /api/auctions creates active auction with Cloudinary image (201)')

  const createZeroBid = await apiRequest('/auctions', {
    method: 'POST',
    token: sellerToken,
    body: {
      title: `${RUN_ID} Zero Bid Test Watch`,
      description: 'Integration test watch listing that closes without bids.',
      category: 'Watches & Horology',
      itemCondition: 'Mint',
      startingPrice: 5000,
      minBidIncrement: 500,
      startTime: new Date(now - 60_000).toISOString(),
      endTime: new Date(now + 3600_000).toISOString(),
    },
  })
  assert.equal(createZeroBid.status, 201)
  const zeroBidAuction = createZeroBid.data.data.auction
  createdAuctionIds.push(zeroBidAuction.id)

  const createCancelable = await apiRequest('/auctions', {
    method: 'POST',
    token: sellerToken,
    body: {
      title: `${RUN_ID} Cancelable Upcoming Lot`,
      description: 'Integration test upcoming listing to verify seller edit and cancel.',
      category: 'Audio & Vinyl Records',
      itemCondition: 'New / Sealed',
      startingPrice: 3000,
      minBidIncrement: 200,
      startTime: new Date(now + 7200_000).toISOString(),
      endTime: new Date(now + 14400_000).toISOString(),
    },
  })
  assert.equal(createCancelable.status, 201)
  const cancelableAuction = createCancelable.data.data.auction
  createdAuctionIds.push(cancelableAuction.id)

  // List / Search / Filter
  const searchRes = await apiRequest(`/auctions?q=${encodeURIComponent(RUN_ID)}&category=${encodeURIComponent('Cameras & Optics')}`)
  assert.equal(searchRes.status, 200)
  assert.ok(searchRes.data.data.serverTime)
  assert.equal(searchRes.data.data.auctions.length, 1)
  assert.equal(searchRes.data.data.auctions[0].id, activeAuction.id)
  pass('GET /api/auctions search/filter returns matching lot and serverTime')

  // Seller /my route order, status filters, and auction ID validation
  const unauthMy = await apiRequest('/auctions/my')
  assert.equal(unauthMy.status, 401)

  for (const statusParam of [
    '',
    '?status=all&limit=50',
    '?status=live',
    '?status=active',
    '?status=upcoming',
    '?status=completed',
    '?status=cancelled',
  ]) {
    const myRes = await apiRequest(`/auctions/my${statusParam}`, { token: sellerToken })
    assert.equal(myRes.status, 200)
    assert.ok(Array.isArray(myRes.data.data.auctions))
    assert.ok(myRes.data.data.stats)
  }

  const invalidMyStatus = await apiRequest('/auctions/my?status=invalid_status', { token: sellerToken })
  assert.equal(invalidMyStatus.status, 400)
  assert.equal(invalidMyStatus.data.message, 'Invalid status filter.')

  const validById = await apiRequest(`/auctions/${activeAuction.id}`)
  assert.equal(validById.status, 200)
  assert.equal(validById.data.data.auction.id, activeAuction.id)

  const invalidById = await apiRequest('/auctions/invalid-id')
  assert.equal(invalidById.status, 400)
  assert.equal(invalidById.data.message, 'Invalid auction ID.')
  pass('GET /api/auctions/my status filters and /:id validation verified without route conflict')

  // Validation on PATCH
  const badPatch = await apiRequest(`/auctions/${cancelableAuction.id}`, {
    method: 'PATCH',
    token: sellerToken,
    body: { startingPrice: 100 },
  })
  assert.equal(badPatch.status, 400)

  const goodPatch = await apiRequest(`/auctions/${cancelableAuction.id}`, {
    method: 'PATCH',
    token: sellerToken,
    body: {
      title: `${RUN_ID} Updated Upcoming Lot`,
      startingPrice: 3500,
      minBidIncrement: 250,
    },
  })
  assert.equal(goodPatch.status, 200)
  assert.equal(Number(goodPatch.data.data.auction.startingPrice), 3500)
  pass('PATCH /api/auctions/:id validates pricing and updates upcoming lot')

  // 5. Watchlists
  const watchAdd1 = await apiRequest(`/watchlists/${activeAuction.id}`, {
    method: 'POST',
    token: buyer1Token,
  })
  assert.equal(watchAdd1.status, 201)

  const watchAddDup = await apiRequest(`/watchlists/${activeAuction.id}`, {
    method: 'POST',
    token: buyer1Token,
  })
  assert.equal(watchAddDup.status, 200)

  const watchList = await apiRequest('/watchlists', { token: buyer1Token })
  assert.equal(watchList.status, 200)
  assert.ok(watchList.data.data.watchlist.some((w) => w.auctionId === activeAuction.id))

  const watchDel = await apiRequest(`/watchlists/${activeAuction.id}`, {
    method: 'DELETE',
    token: buyer1Token,
  })
  assert.equal(watchDel.status, 200)
  pass('Watchlist add (201), duplicate (200), list, and delete (200) verified')

  // 6. Real-time Socket.IO + Bidding + Concurrency
  const buyer1Socket = await connectTestSocket(buyer1Token)
  const sellerSocket = await connectTestSocket(sellerToken)
  buyer1Socket.emit('join:auction', activeAuction.id)

  // Self-bid rejected
  const selfBid = await apiRequest('/bids', {
    method: 'POST',
    token: sellerToken,
    body: { auctionId: activeAuction.id, amount: 10000 },
  })
  assert.equal(selfBid.status, 403)
  pass('Self-bid rejected (403)')

  // First valid bid with live Socket.IO listeners
  const bidEventPromise = waitForEvent(
    buyer1Socket,
    'bid:new',
    6000,
    (p) => p?.auction?.id === activeAuction.id && p?.bid?.amount === 10000
  )
  const sellerNotifPromise = waitForEvent(
    sellerSocket,
    'notification:new',
    6000,
    (n) => n?.auctionId === activeAuction.id && n?.type === 'new_bid'
  )

  const firstBid = await apiRequest('/bids', {
    method: 'POST',
    token: buyer1Token,
    body: { auctionId: activeAuction.id, amount: 10000 },
  })
  assert.equal(firstBid.status, 201)
  await Promise.all([bidEventPromise, sellerNotifPromise])
  pass('First valid bid (201) broadcasts live bid:new and seller notification:new')

  // Below increment rejected
  const lowBid = await apiRequest('/bids', {
    method: 'POST',
    token: buyer2Token,
    body: { auctionId: activeAuction.id, amount: 10200 },
  })
  assert.equal(lowBid.status, 409)
  pass('Bid below minimum increment rejected (409)')

  // Locked pricing update after bid rejected
  const lockedPatch = await apiRequest(`/auctions/${activeAuction.id}`, {
    method: 'PATCH',
    token: sellerToken,
    body: { startingPrice: 12000 },
  })
  assert.equal(lockedPatch.status, 400)
  pass('Locked pricing edit rejected after first bid (400)')

  // Seller cancel with bids rejected
  const cancelWithBids = await apiRequest(`/auctions/${activeAuction.id}`, {
    method: 'DELETE',
    token: sellerToken,
  })
  assert.equal(cancelWithBids.status, 400)
  pass('Seller cancel rejected on auction with bids (400)')

  // Concurrent identical bids (SELECT ... FOR UPDATE race condition test)
  const outbidNotifPromise = waitForEvent(
    buyer1Socket,
    'notification:new',
    6000,
    (n) => n?.auctionId === activeAuction.id && n?.type === 'outbid'
  )
  const [raceA, raceB] = await Promise.all([
    apiRequest('/bids', {
      method: 'POST',
      token: buyer1Token,
      body: { auctionId: activeAuction.id, amount: 10500 },
    }),
    apiRequest('/bids', {
      method: 'POST',
      token: buyer2Token,
      body: { auctionId: activeAuction.id, amount: 10500 },
    }),
  ])
  const raceStatuses = [raceA.status, raceB.status].sort()
  assert.deepEqual(raceStatuses, [201, 409], `Expected [201, 409], got ${JSON.stringify(raceStatuses)}`)
  const winnerBidRes = raceA.status === 201 ? raceA : raceB
  const expectedWinnerId = winnerBidRes.data.data.bid.bidderId

  if (expectedWinnerId === buyer2.id) {
    await outbidNotifPromise
    pass('Concurrent identical bids serialized cleanly ([201, 409]) + outbid notification emitted')
  } else {
    // Wait briefly so no stray unhandled rejection from outbidNotifPromise
    outbidNotifPromise.catch(() => {})
    pass('Concurrent identical bids serialized cleanly ([201, 409])')
  }

  // Ensure buyer2 places one final higher bid so buyer1 definitely gets an outbid alert if buyer1 won the race
  let finalWinnerId = expectedWinnerId
  let finalAmount = 10500
  if (expectedWinnerId === buyer1.id) {
    const outbidWait = waitForEvent(
      buyer1Socket,
      'notification:new',
      6000,
      (n) => n?.auctionId === activeAuction.id && n?.type === 'outbid'
    )
    const higher = await apiRequest('/bids', {
      method: 'POST',
      token: buyer2Token,
      body: { auctionId: activeAuction.id, amount: 11000 },
    })
    assert.equal(higher.status, 201)
    await outbidWait
    finalWinnerId = buyer2.id
    finalAmount = 11000
    pass('Outbid notification delivered live to displaced bidder')
  }

  // Verify Seller Bids endpoint
  const sellerBidsRes = await apiRequest('/bids/seller', { token: sellerToken })
  assert.equal(sellerBidsRes.status, 200)
  assert.ok(sellerBidsRes.data.data.bids.some((b) => b.auctionId === activeAuction.id))
  pass('GET /api/bids/seller returns incoming bids for seller')

  // Verify Seller cancel on zero-bid upcoming lot emits auction:ended (cancelled)
  buyer1Socket.emit('join:auction', cancelableAuction.id)
  const cancelEventPromise = waitForEvent(
    buyer1Socket,
    'auction:ended',
    6000,
    (p) => p?.auctionId === cancelableAuction.id && p?.status === 'cancelled'
  )
  const cancelOk = await apiRequest(`/auctions/${cancelableAuction.id}`, {
    method: 'DELETE',
    token: sellerToken,
  })
  assert.equal(cancelOk.status, 200)
  assert.equal(cancelOk.data.data.auction.status, 'cancelled')
  await cancelEventPromise
  pass('DELETE /api/auctions/:id cancels 0-bid lot and broadcasts cancelled event')

  // 7. Notifications read/read-all
  const notifList = await apiRequest('/notifications', { token: sellerToken })
  assert.equal(notifList.status, 200)
  assert.ok(notifList.data.data.notifications.length > 0)
  const firstNotifId = notifList.data.data.notifications[0].id
  const markOne = await apiRequest(`/notifications/${firstNotifId}/read`, {
    method: 'PATCH',
    token: sellerToken,
  })
  assert.equal(markOne.status, 200)
  const markAll = await apiRequest('/notifications/read-all', {
    method: 'PATCH',
    token: sellerToken,
  })
  assert.equal(markAll.status, 200)
  pass('Notifications fetch, mark-one-read, and mark-all-read verified')

  // 8. Automatic Auction Closing & Winner Determination via live server scheduler
  const endedActivePromise = waitForEvent(
    buyer1Socket,
    'auction:ended',
    25000,
    (p) => p?.auctionId === activeAuction.id && p?.status === 'completed'
  )
  const endedZeroPromise = waitForEvent(
    buyer1Socket,
    'auction:ended',
    25000,
    (p) => p?.auctionId === zeroBidAuction.id && p?.status === 'completed'
  )
  buyer1Socket.emit('join:auction', zeroBidAuction.id)

  const pastEnd = new Date(Date.now() - 60_000)
  await Auction.update(
    { endTime: pastEnd },
    { where: { id: { [Op.in]: [activeAuction.id, zeroBidAuction.id] } } }
  )

  console.log('INFO  Waiting for live 15s backend scheduler to auto-close expired test lots...')
  const [endedActivePayload, endedZeroPayload] = await Promise.all([
    endedActivePromise,
    endedZeroPromise,
  ])

  assert.equal(endedActivePayload.winner?.id, finalWinnerId)
  assert.equal(Number(endedActivePayload.finalBid), finalAmount)
  assert.equal(endedZeroPayload.winner, null)

  const closedActive = await apiRequest(`/auctions/${activeAuction.id}`)
  assert.equal(closedActive.data.data.auction.status, 'completed')
  assert.equal(closedActive.data.data.auction.winnerId, finalWinnerId)

  const closedZero = await apiRequest(`/auctions/${zeroBidAuction.id}`)
  assert.equal(closedZero.data.data.auction.status, 'completed')
  assert.equal(closedZero.data.data.auction.winnerId, null)

  const wonNotif = await Notification.findOne({
    where: { userId: finalWinnerId, auctionId: activeAuction.id, type: 'auction_won' },
  })
  assert.ok(wonNotif, 'Winner should receive auction_won notification')
  pass('Live scheduler closed expired lots, picked winner, handled 0-bid lot, and created notifications')

  // Late bid rejected
  const lateBid = await apiRequest('/bids', {
    method: 'POST',
    token: buyer1Token,
    body: { auctionId: activeAuction.id, amount: finalAmount + 500 },
  })
  assert.equal(lateBid.status, 400)
  pass('Late bid on completed auction rejected (400)')

  // Cancelling completed auction rejected
  const adminCancelCompleted = await apiRequest(`/admin/auctions/${activeAuction.id}`, {
    method: 'DELETE',
    token: adminToken,
  })
  assert.equal(adminCancelCompleted.status, 400)
  pass('Admin cannot cancel already completed auction (400)')

  // Admin stats & listings check
  const adminStats = await apiRequest('/admin/stats', { token: adminToken })
  assert.equal(adminStats.status, 200)
  const adminAuctions = await apiRequest('/admin/auctions', { token: adminToken })
  assert.equal(adminAuctions.status, 200)
  const matchedAdminRow = adminAuctions.data.data.auctions.find((a) => a.id === activeAuction.id)
  assert.ok(matchedAdminRow?.winner?.fullName, 'Admin auctions response should include winner object')
  pass('Admin stats and auctions endpoints verified (winner included)')

  console.log(`\nALL ${passed} INTEGRATION ASSERTIONS PASSED.\n`)
}

async function cleanup() {
  for (const s of sockets) {
    try {
      s.disconnect()
    } catch {
      // ignore
    }
  }

  for (const publicId of createdCloudinaryIds) {
    try {
      await deleteImage(publicId)
    } catch {
      console.warn(`WARN  Failed to remove Cloudinary test asset: ${publicId}`)
    }
  }

  if (createdAuctionIds.length > 0 || createdUserIds.length > 0) {
    const notifOr = []
    if (createdAuctionIds.length > 0) notifOr.push({ auctionId: { [Op.in]: createdAuctionIds } })
    if (createdUserIds.length > 0) notifOr.push({ userId: { [Op.in]: createdUserIds } })
    await Notification.destroy({ where: { [Op.or]: notifOr } })

    const watchOr = []
    if (createdAuctionIds.length > 0) watchOr.push({ auctionId: { [Op.in]: createdAuctionIds } })
    if (createdUserIds.length > 0) watchOr.push({ userId: { [Op.in]: createdUserIds } })
    await Watchlist.destroy({ where: { [Op.or]: watchOr } })

    const bidOr = []
    if (createdAuctionIds.length > 0) bidOr.push({ auctionId: { [Op.in]: createdAuctionIds } })
    if (createdUserIds.length > 0) bidOr.push({ bidderId: { [Op.in]: createdUserIds } })
    await Bid.destroy({ where: { [Op.or]: bidOr } })

    if (createdAuctionIds.length > 0) {
      await AuctionImage.destroy({ where: { auctionId: { [Op.in]: createdAuctionIds } } })
      await Auction.destroy({ where: { id: { [Op.in]: createdAuctionIds } } })
    }

    if (createdUserIds.length > 0) {
      await User.destroy({ where: { id: { [Op.in]: createdUserIds } } })
    }
  }

  await sequelize.close()
  console.log('Cleanup complete: temporary test rows and Cloudinary asset removed.')
}

let failed = false
try {
  await run()
} catch (error) {
  failed = true
  console.error('\nINTEGRATION TEST FAILED:', error)
} finally {
  await cleanup()
}

if (failed) process.exit(1)
