import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { Plus } from 'lucide-react'
import StatCard from '../components/StatCard'
import StatusBadge from '../components/StatusBadge'
import { StaggerContainer, StaggerItem } from '../components/motion/MotionPrimitives'
import { fetchAuctions } from '../services/auctionService'
import { fetchSellerBids } from '../services/bidService'
import {
  fetchMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/dashboardService'
import { connectSocket } from '../services/socket'
import { formatINR } from '../utils/formatCurrency'

function formatDateTime(isoString) {
  if (!isoString) return ''
  return new Date(isoString).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function SellerEarningsPage() {
  const user = useSelector((state) => state.auth.user)
  const token = useSelector((state) => state.auth.token)
  const [activeTab, setActiveTab] = useState('sales')
  const [listings, setListings] = useState([])
  const [incomingBids, setIncomingBids] = useState([])
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadData = useCallback(
    async ({ silent = false } = {}) => {
      if (!user?.id) return
      try {
        if (!silent) setLoading(true)
        setError('')
        const [auctionsRes, sellerBids, notifRes] = await Promise.all([
          fetchAuctions({ sellerId: user.id, limit: 50 }),
          fetchSellerBids(),
          fetchMyNotifications(),
        ])
        setListings(auctionsRes.auctions)
        setIncomingBids(sellerBids)
        setNotifications(notifRes.notifications || [])
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load sales and activity.')
      } finally {
        if (!silent) setLoading(false)
      }
    },
    [user]
  )

  useEffect(() => {
    if (!user?.id) return undefined
    let isCurrent = true

    async function loadInitial() {
      try {
        const [auctionsRes, sellerBids, notifRes] = await Promise.all([
          fetchAuctions({ sellerId: user.id, limit: 50 }),
          fetchSellerBids(),
          fetchMyNotifications(),
        ])
        if (!isCurrent) return
        setListings(auctionsRes.auctions)
        setIncomingBids(sellerBids)
        setNotifications(notifRes.notifications || [])
      } catch (err) {
        if (isCurrent) {
          setError(err.response?.data?.message || 'Unable to load sales and activity.')
        }
      } finally {
        if (isCurrent) setLoading(false)
      }
    }

    loadInitial()
    return () => {
      isCurrent = false
    }
  }, [user])

  useEffect(() => {
    if (!token) return undefined
    const socket = connectSocket(token)
    const refresh = () => loadData({ silent: true })

    socket.on('notification:new', refresh)
    socket.on('auction:ended', refresh)

    return () => {
      socket.off('notification:new', refresh)
      socket.off('auction:ended', refresh)
    }
  }, [token, loadData])

  const completedWithWinner = listings.filter(
    (l) => l.status === 'completed' && l.winnerId !== null
  )
  const completedNoBids = listings.filter(
    (l) => l.status === 'completed' && l.winnerId === null
  )
  const totalRevenue = completedWithWinner.reduce(
    (sum, l) => sum + (l.currentHighestBid ?? 0),
    0
  )
  const unreadCount = notifications.filter((n) => !n.isRead).length

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead()
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
    } catch {
      setError('Failed to mark notifications as read.')
    }
  }

  const handleMarkOneRead = async (id) => {
    try {
      await markNotificationRead(id)
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      )
    } catch {
      setError('Failed to mark notification as read.')
    }
  }

  const tabs = [
    { id: 'sales', label: `Completed Sales (${completedWithWinner.length})` },
    { id: 'bids', label: `Incoming Bids (${incomingBids.length})` },
    { id: 'notifications', label: `Notifications (${unreadCount})` },
  ]

  return (
    <div className="flex flex-col gap-8">
      <div className="rounded-2xl bg-winbid-navy-gradient text-white p-6 lg:p-8 shadow-(--shadow-elevated) flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="block font-label text-xs font-bold text-accent uppercase tracking-wider mb-1">
            Seller Workspace
          </span>
          <h1 className="font-headline text-3xl lg:text-[36px] font-extrabold tracking-tight text-white">
            Sales &amp; Earnings
          </h1>
          <p className="text-sm text-white/75 mt-1">
            Review completed auction results, winning bidders, incoming bids, and seller alerts.
          </p>
        </div>

        <Link
          to="/seller/create-auction"
          className="inline-flex items-center gap-1.5 bg-accent text-navy-deep px-5 py-2.5 rounded-xl font-label text-sm font-bold hover:bg-accent-hover transition-colors shadow-sm"
        >
          <Plus size={17} aria-hidden="true" />
          <span>Create Auction</span>
        </Link>
      </div>

      {error && (
        <div
          role="alert"
          className="bg-error-container border border-error/30 text-on-error-container rounded-md p-gutter-md text-xs"
        >
          {error}
        </div>
      )}

      <StaggerContainer animateImmediately className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        <StaggerItem>
          <StatCard label="Total Winning Bids" value={formatINR(totalRevenue)} tone="primary" hint="Completed auctions only" />
        </StaggerItem>
        <StaggerItem>
          <StatCard label="Sold Lots" value={completedWithWinner.length} hint={`${completedNoBids.length} ended with no bids`} />
        </StaggerItem>
        <StaggerItem>
          <StatCard label="Incoming Bids" value={incomingBids.length} hint="Most recent 50 bids" />
        </StaggerItem>
        <StaggerItem>
          <StatCard label="Unread Alerts" value={unreadCount} hint="Live seller notifications" />
        </StaggerItem>
      </StaggerContainer>

      {loading ? (
        <div className="py-section-sm text-center font-mono text-xs text-on-surface-variant">
          Loading sales and activity...
        </div>
      ) : (
        <div className="flex flex-col gap-gutter-lg">
          <div
            role="tablist"
            aria-label="Sales and earnings sections"
            className="border-b border-outline-variant flex items-center gap-gutter-lg overflow-x-auto"
          >
            {tabs.map((tab) => {
              const active = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`pb-3 border-b-2 font-label text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'border-primary text-primary'
                      : 'border-transparent text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>

          {activeTab === 'sales' &&
            (completedWithWinner.length > 0 || completedNoBids.length > 0 ? (
              <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-(--shadow-card) overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[680px]">
                  <thead>
                    <tr className="bg-surface-container-low border-b border-outline-variant">
                      <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant">Listing</th>
                      <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant">Winner</th>
                      <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant">Final Bid</th>
                      <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant">Ended</th>
                      <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {[...completedWithWinner, ...completedNoBids].map((item) => (
                      <tr key={item.id} className="hover:bg-surface-container-low/50 transition-colors">
                        <td className="py-3.5 px-gutter-md">
                          <p className="font-title text-sm font-semibold text-on-surface">{item.title}</p>
                          <p className="text-xs text-on-surface-variant">{item.category}</p>
                        </td>
                        <td className="py-3.5 px-gutter-md text-xs text-on-surface">
                          {item.winner ? (
                            <span className="font-semibold">{item.winner.fullName}</span>
                          ) : (
                            <span className="text-on-surface-variant">No bids received</span>
                          )}
                        </td>
                        <td className="py-3.5 px-gutter-md font-mono text-xs font-medium text-primary tabular-nums">
                          {item.currentHighestBid !== null
                            ? formatINR(item.currentHighestBid)
                            : '—'}
                        </td>
                        <td className="py-3.5 px-gutter-md text-xs text-on-surface-variant">
                          {formatDateTime(item.endTime)}
                        </td>
                        <td className="py-3.5 px-gutter-md text-right">
                          <Link
                            to={`/auctions/${item.id}`}
                            className="inline-flex items-center justify-center bg-surface-container-lowest border border-outline-variant text-on-surface px-3 py-1.5 rounded font-label text-xs font-semibold hover:border-primary hover:text-primary transition-colors"
                          >
                            View Lot
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="bg-surface-container-low border border-outline-variant rounded-md p-gutter-xl text-center text-xs text-on-surface-variant">
                No completed auctions yet. Once an active auction closes, final prices and winners appear here.
              </div>
            ))}

          {activeTab === 'bids' &&
            (incomingBids.length > 0 ? (
              <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-(--shadow-card) overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[680px]">
                  <thead>
                    <tr className="bg-surface-container-low border-b border-outline-variant">
                      <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant">Listing</th>
                      <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant">Bidder</th>
                      <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant">Amount</th>
                      <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant">Status</th>
                      <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant">Placed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {incomingBids.map((bid) => (
                      <tr key={bid.id} className="hover:bg-surface-container-low/50 transition-colors">
                        <td className="py-3.5 px-gutter-md">
                          <Link
                            to={`/auctions/${bid.auctionId}`}
                            className="font-title text-sm font-semibold text-on-surface hover:text-primary"
                          >
                            {bid.auction?.title || `Auction #${bid.auctionId}`}
                          </Link>
                        </td>
                        <td className="py-3.5 px-gutter-md text-xs text-on-surface">
                          {bid.bidder?.fullName || `Bidder #${bid.bidderId}`}
                        </td>
                        <td className="py-3.5 px-gutter-md font-mono text-xs font-medium text-primary tabular-nums">
                          {formatINR(bid.amount)}
                        </td>
                        <td className="py-3.5 px-gutter-md">
                          <StatusBadge status={bid.auction?.status || 'active'} />
                        </td>
                        <td className="py-3.5 px-gutter-md text-xs text-on-surface-variant">
                          {formatDateTime(bid.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="bg-surface-container-low border border-outline-variant rounded-md p-gutter-xl text-center text-xs text-on-surface-variant">
                No bids received on your listings yet.
              </div>
            ))}

          {activeTab === 'notifications' && (
            <div className="flex flex-col gap-gutter-md">
              {unreadCount > 0 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="font-label text-xs font-semibold text-primary hover:underline cursor-pointer"
                  >
                    Mark all as read
                  </button>
                </div>
              )}

              {notifications.length > 0 ? (
                <div className="bg-surface-container-lowest border border-outline-variant rounded-md divide-y divide-outline-variant">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md ${
                        n.isRead ? '' : 'bg-secondary-container/25'
                      }`}
                    >
                      <div className="flex flex-col gap-1">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                          {n.type.replace('_', ' ')}
                        </span>
                        <p className="text-xs text-on-surface">{n.message}</p>
                        <span className="text-[11px] text-on-surface-variant">
                          {formatDateTime(n.createdAt)}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        {!n.isRead && (
                          <button
                            type="button"
                            onClick={() => handleMarkOneRead(n.id)}
                            className="font-label text-xs text-on-surface-variant hover:text-primary cursor-pointer"
                          >
                            Mark read
                          </button>
                        )}
                        {n.auctionId && (
                          <Link
                            to={`/auctions/${n.auctionId}`}
                            className="font-label text-xs font-semibold text-primary hover:underline"
                          >
                            View Lot →
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-surface-container-low border border-outline-variant rounded-md p-gutter-xl text-center text-xs text-on-surface-variant">
                  No seller notifications yet.
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default SellerEarningsPage
