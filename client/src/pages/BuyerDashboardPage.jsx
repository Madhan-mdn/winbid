import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import PageHeaderBanner from '../components/PageHeaderBanner'
import StatCard from '../components/StatCard'
import StatusBadge from '../components/StatusBadge'
import RollingCountdown from '../components/RollingCountdown'
import { StaggerContainer, StaggerItem } from '../components/motion/MotionPrimitives'
import { fetchMyBids } from '../services/bidService'
import { fetchAuctions } from '../services/auctionService'
import { connectSocket } from '../services/socket'
import {
  fetchMyNotifications,
  fetchMyWatchlist,
  markAllNotificationsRead,
  markNotificationRead,
  removeFromWatchlist,
} from '../services/dashboardService'
import { formatINR } from '../utils/formatCurrency'

function formatBidDate(isoString) {
  if (!isoString) return ''
  return new Date(isoString).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function BuyerDashboardPage() {
  const user = useSelector((state) => state.auth.user)
  const token = useSelector((state) => state.auth.token)
  const [searchParams, setSearchParams] = useSearchParams()
  const tabParam = searchParams.get('tab')
  const validTabs = ['active', 'history', 'watchlist', 'won', 'notifications']
  const activeTab = validTabs.includes(tabParam) ? tabParam : 'active'
  const setActiveTab = (tabId) => setSearchParams(tabId === 'active' ? {} : { tab: tabId })
  const [bids, setBids] = useState([])
  const [watchlist, setWatchlist] = useState([])
  const [wonAuctions, setWonAuctions] = useState([])
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadDashboard = useCallback(
    async ({ silent = false } = {}) => {
      try {
        if (!silent) setLoading(true)
        setError('')
        const [myBids, myWatchlist, completedRes, notifData] = await Promise.all([
          fetchMyBids(),
          fetchMyWatchlist(),
          fetchAuctions({ status: 'completed', limit: 50 }),
          fetchMyNotifications(),
        ])

        setBids(myBids)
        setWatchlist(myWatchlist)
        setWonAuctions(
          completedRes.auctions.filter((a) => user && a.winnerId === user.id)
        )
        setNotifications(notifData.notifications || [])
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load buyer dashboard.')
      } finally {
        if (!silent) setLoading(false)
      }
    },
    [user]
  )

  useEffect(() => {
    let isCurrent = true

    async function loadInitial() {
      try {
        const [myBids, myWatchlist, completedRes, notifData] = await Promise.all([
          fetchMyBids(),
          fetchMyWatchlist(),
          fetchAuctions({ status: 'completed', limit: 50 }),
          fetchMyNotifications(),
        ])
        if (!isCurrent) return
        setBids(myBids)
        setWatchlist(myWatchlist)
        setWonAuctions(
          completedRes.auctions.filter((a) => user && a.winnerId === user.id)
        )
        setNotifications(notifData.notifications || [])
      } catch (err) {
        if (isCurrent) {
          setError(err.response?.data?.message || 'Unable to load buyer dashboard.')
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
    const refresh = () => loadDashboard({ silent: true })

    socket.on('notification:new', refresh)
    socket.on('auction:ended', refresh)

    return () => {
      socket.off('notification:new', refresh)
      socket.off('auction:ended', refresh)
    }
  }, [token, loadDashboard])

  // Group bids by auction, keeping the buyer's highest bid per active auction
  const activeBidSummaries = useMemo(() => {
    const map = new Map()
    for (const bid of bids) {
      if (!bid.auction || bid.auction.status !== 'active') continue
      const existing = map.get(bid.auctionId)
      if (!existing || bid.amount > existing.yourBid) {
        const highest = bid.auction.currentHighestBid ?? bid.amount
        map.set(bid.auctionId, {
          auction: bid.auction,
          yourBid: bid.amount,
          highestBid: highest,
          status: bid.amount >= highest ? 'leading' : 'outbid',
        })
      }
    }
    return Array.from(map.values())
  }, [bids])

  const outbidCount = activeBidSummaries.filter((b) => b.status === 'outbid').length
  const unreadCount = notifications.filter((n) => !n.isRead).length
  const totalWonValue = wonAuctions.reduce(
    (sum, item) => sum + (item.currentHighestBid ?? item.startingPrice),
    0
  )

  const handleRemoveWatch = async (auctionId) => {
    try {
      await removeFromWatchlist(auctionId)
      setWatchlist((prev) => prev.filter((item) => item.auctionId !== auctionId))
    } catch {
      setError('Failed to remove item from watchlist.')
    }
  }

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
    { id: 'active', label: `Active Bids (${activeBidSummaries.length})` },
    { id: 'history', label: `Bidding History (${bids.length})` },
    { id: 'watchlist', label: `Watchlist (${watchlist.length})` },
    { id: 'won', label: `Won Auctions (${wonAuctions.length})` },
    { id: 'notifications', label: `Notifications (${unreadCount})` },
  ]

  return (
    <div>
      <PageHeaderBanner
        eyebrow="Buyer Workspace"
        title="Dashboard"
        description="Track your active bids, complete bidding history, watchlist, won lots, and alerts."
        action={
          <Link
            to="/auctions"
            className="inline-flex items-center justify-center bg-accent text-navy-deep px-5 py-2.5 rounded-xl font-label text-sm font-bold hover:bg-accent-hover transition-colors"
          >
            Explore Auctions
          </Link>
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">

      {error && (
        <div role="alert" className="bg-error-container border border-error/30 text-on-error-container rounded-md p-gutter-md text-xs">
          {error}
        </div>
      )}

      <StaggerContainer animateImmediately className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        <StaggerItem>
          <StatCard
            label="Active Bids"
            value={activeBidSummaries.length}
            hint={`${activeBidSummaries.length - outbidCount} leading · ${outbidCount} outbid`}
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            label="Outbid Alerts"
            value={outbidCount}
            tone={outbidCount > 0 ? 'error' : 'primary'}
            hint={outbidCount > 0 ? 'Action needed' : 'All bids leading'}
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard label="Watchlist" value={watchlist.length} hint="Saved lots" />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            label="Won Auctions"
            value={wonAuctions.length}
            hint={`${formatINR(totalWonValue)} total`}
          />
        </StaggerItem>
      </StaggerContainer>

      {loading ? (
        <div className="py-section-sm text-center font-mono text-xs text-on-surface-variant">
          Loading your dashboard...
        </div>
      ) : (
        <div className="flex flex-col gap-gutter-lg">
          <div
            role="tablist"
            aria-label="Buyer dashboard sections"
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

          {activeTab === 'active' &&
            (activeBidSummaries.length > 0 ? (
              <div className="flex flex-col gap-gutter-md">
                {activeBidSummaries.map(({ auction, yourBid, highestBid, status }) => (
                  <article
                    key={auction.id}
                    className={`bg-surface-container-lowest border rounded-2xl shadow-(--shadow-card) p-5 flex flex-wrap items-center justify-between gap-6 ${
                      status === 'outbid' ? 'border-error/50 ring-1 ring-error/15' : 'border-outline-variant'
                    }`}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      {auction.images?.[0]?.imageUrl && (
                        <img
                          src={auction.images[0].imageUrl}
                          alt=""
                          className="w-14 h-14 rounded-xl object-cover border border-outline-variant shrink-0"
                        />
                      )}
                      <div className="flex flex-col gap-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <StatusBadge status={status} />
                          <span className="text-xs text-on-surface-variant">{auction.category}</span>
                        </div>
                        <h2 className="font-headline text-base font-bold text-navy-deep truncate">
                          {auction.title}
                        </h2>
                        <div className="flex items-center gap-2 text-xs text-on-surface-variant">
                          <span>Ends in</span>
                          <RollingCountdown
                            endTime={auction.endTime}
                            size="sm"
                            variant={status === 'outbid' ? 'urgent' : 'default'}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-6">
                      <div className="text-right">
                        <span className="block text-xs text-on-surface-variant">Your Bid</span>
                        <span className="font-numeric text-sm font-bold text-navy-deep tabular-nums">
                          {formatINR(yourBid)}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="block text-xs text-on-surface-variant">Highest Bid</span>
                        <span
                          className={`font-numeric text-sm font-bold tabular-nums ${
                            status === 'outbid' ? 'text-error' : 'text-accent-hover'
                          }`}
                        >
                          {formatINR(highestBid)}
                        </span>
                      </div>
                      <Link
                        to={`/auctions/${auction.id}`}
                        className={`inline-flex items-center justify-center px-4 py-2 rounded-xl font-label text-xs font-bold transition-colors ${
                          status === 'outbid'
                            ? 'bg-accent text-navy-deep hover:bg-accent-hover'
                            : 'bg-primary text-white hover:bg-navy-deep'
                        }`}
                      >
                        {status === 'outbid' ? 'Bid Again' : 'View Lot'}
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="bg-surface-container-low border border-outline-variant rounded-md p-gutter-xl text-center text-xs text-on-surface-variant">
                You have no active bids yet. Browse live auctions to start bidding.
              </div>
            ))}

          {activeTab === 'history' &&
            (bids.length > 0 ? (
              <div className="bg-surface-container-lowest border border-outline-variant rounded-md overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[680px]">
                  <thead>
                    <tr className="bg-surface-container-low border-b border-outline-variant">
                      <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant">Lot</th>
                      <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant">Placed</th>
                      <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant">Your Bid</th>
                      <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant">Highest Bid</th>
                      <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant">Outcome</th>
                      <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {bids.map((bid) => {
                      const a = bid.auction
                      const highest = a?.currentHighestBid ?? bid.amount
                      let badgeStatus = 'outbid'
                      let badgeLabel = 'Outbid'
                      if (a?.status === 'cancelled') {
                        badgeStatus = 'cancelled'
                        badgeLabel = 'Cancelled'
                      } else if (a?.status === 'completed') {
                        if (a.winnerId === user?.id && bid.amount >= highest) {
                          badgeStatus = 'completed'
                          badgeLabel = 'Won'
                        } else {
                          badgeStatus = 'completed'
                          badgeLabel = 'Ended'
                        }
                      } else if (bid.amount >= highest) {
                        badgeStatus = 'leading'
                        badgeLabel = 'Leading'
                      }

                      return (
                        <tr key={bid.id} className="hover:bg-surface-container-low/50 transition-colors">
                          <td className="py-3.5 px-gutter-md">
                            <p className="font-title text-sm font-semibold text-on-surface">
                              {a?.title || `Auction #${bid.auctionId}`}
                            </p>
                            <p className="text-xs text-on-surface-variant">{a?.category || ''}</p>
                          </td>
                          <td className="py-3.5 px-gutter-md text-xs text-on-surface-variant">
                            {formatBidDate(bid.createdAt)}
                          </td>
                          <td className="py-3.5 px-gutter-md font-mono text-xs font-medium text-on-surface tabular-nums">
                            {formatINR(bid.amount)}
                          </td>
                          <td className="py-3.5 px-gutter-md font-mono text-xs text-on-surface-variant tabular-nums">
                            {formatINR(highest)}
                          </td>
                          <td className="py-3.5 px-gutter-md">
                            <StatusBadge status={badgeStatus} label={badgeLabel} />
                          </td>
                          <td className="py-3.5 px-gutter-md text-right">
                            <Link
                              to={`/auctions/${bid.auctionId}`}
                              className="inline-flex items-center justify-center bg-surface-container-lowest border border-outline-variant text-on-surface px-3 py-1.5 rounded font-label text-xs font-semibold hover:border-primary hover:text-primary transition-colors"
                            >
                              View Lot
                            </Link>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="bg-surface-container-low border border-outline-variant rounded-md p-gutter-xl text-center text-xs text-on-surface-variant">
                You haven&apos;t placed any bids yet.
              </div>
            ))}

          {activeTab === 'watchlist' &&
            (watchlist.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
                {watchlist.map((entry) => {
                  const a = entry.auction
                  if (!a) return null
                  return (
                    <article
                      key={entry.id}
                      className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md flex flex-col justify-between gap-gutter-md"
                    >
                      <div className="flex flex-col gap-1">
                        <span className="text-xs text-on-surface-variant">
                          {a.category} · {a.bidCount} bids
                        </span>
                        <h2 className="font-title text-sm font-semibold text-on-surface">
                          {a.title}
                        </h2>
                        <span className="font-mono text-sm font-medium text-primary tabular-nums mt-1">
                          {formatINR(a.currentHighestBid ?? a.startingPrice)}
                        </span>
                      </div>
                      <div className="pt-gutter-sm border-t border-outline-variant flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleRemoveWatch(a.id)}
                          className="text-xs font-semibold text-on-surface-variant hover:text-error cursor-pointer"
                        >
                          Remove
                        </button>
                        <Link
                          to={`/auctions/${a.id}`}
                          className="bg-primary text-on-primary px-3 py-1.5 rounded font-label text-xs font-semibold hover:bg-primary-container transition-colors"
                        >
                          View Lot
                        </Link>
                      </div>
                    </article>
                  )
                })}
              </div>
            ) : (
              <div className="bg-surface-container-low border border-outline-variant rounded-md p-gutter-xl text-center text-xs text-on-surface-variant">
                Your watchlist is empty.
              </div>
            ))}

          {activeTab === 'won' &&
            (wonAuctions.length > 0 ? (
              <div className="flex flex-col gap-gutter-md">
                {wonAuctions.map((item) => (
                  <article
                    key={item.id}
                    className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md flex flex-wrap items-center justify-between gap-gutter-lg"
                  >
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <StatusBadge status="completed" label="Won" />
                        <span className="text-xs text-on-surface-variant">{item.category}</span>
                      </div>
                      <h2 className="font-title text-base font-semibold text-on-surface">
                        {item.title}
                      </h2>
                    </div>
                    <div className="text-right">
                      <span className="block text-xs text-on-surface-variant">Winning Bid</span>
                      <span className="font-mono text-sm font-medium text-primary tabular-nums">
                        {formatINR(item.currentHighestBid ?? item.startingPrice)}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="bg-surface-container-low border border-outline-variant rounded-md p-gutter-xl text-center text-xs text-on-surface-variant">
                No won auctions yet.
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
                  No notifications yet.
                </div>
              )}
            </div>
          )}
        </div>
      )}
      </div>
    </div>
  )
}

export default BuyerDashboardPage