import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import StatCard from '../components/StatCard'
import StatusBadge from '../components/StatusBadge'
import CountdownTimer from '../components/CountdownTimer'
import { fetchMyBids } from '../services/bidService'
import { fetchAuctions } from '../services/auctionService'
import {
  fetchMyNotifications,
  fetchMyWatchlist,
  markAllNotificationsRead,
  removeFromWatchlist,
} from '../services/dashboardService'
import { formatINR } from '../utils/formatCurrency'

function BuyerDashboardPage() {
  const user = useSelector((state) => state.auth.user)
  const [activeTab, setActiveTab] = useState('active')
  const [bids, setBids] = useState([])
  const [watchlist, setWatchlist] = useState([])
  const [wonAuctions, setWonAuctions] = useState([])
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isCurrent = true

    async function loadDashboard() {
      try {
        setLoading(true)
        setError('')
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

    loadDashboard()
    return () => {
      isCurrent = false
    }
  }, [user])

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

  const tabs = [
    { id: 'active', label: `Active Bids (${activeBidSummaries.length})` },
    { id: 'watchlist', label: `Watchlist (${watchlist.length})` },
    { id: 'won', label: `Won Auctions (${wonAuctions.length})` },
    { id: 'notifications', label: `Notifications (${unreadCount})` },
  ]

  return (
    <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg py-gutter-xl flex flex-col gap-gutter-xl">
      <div className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div>
          <span className="block font-label text-xs font-semibold text-primary uppercase tracking-wider mb-1">
            Buyer Workspace
          </span>
          <h1 className="font-headline text-3xl lg:text-[40px] lg:leading-[46px] font-semibold tracking-tight text-on-surface">
            Buyer Dashboard
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Track your active bids, watched auctions, won lots, and live alerts.
          </p>
        </div>

        <Link
          to="/auctions"
          className="inline-flex items-center justify-center bg-primary text-on-primary px-gutter-md py-2.5 rounded font-label text-sm font-semibold hover:bg-primary-container transition-colors"
        >
          Explore Auctions
        </Link>
      </div>

      {error && (
        <div role="alert" className="bg-error-container border border-error/30 text-on-error-container rounded-md p-gutter-md text-xs">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        <StatCard
          label="Active Bids"
          value={activeBidSummaries.length}
          hint={`${activeBidSummaries.length - outbidCount} leading · ${outbidCount} outbid`}
        />
        <StatCard
          label="Outbid Alerts"
          value={outbidCount}
          tone={outbidCount > 0 ? 'error' : 'primary'}
          hint={outbidCount > 0 ? 'Action needed' : 'All bids leading'}
        />
        <StatCard label="Watchlist" value={watchlist.length} hint="Saved lots" />
        <StatCard
          label="Won Auctions"
          value={wonAuctions.length}
          hint={`${formatINR(totalWonValue)} total`}
        />
      </div>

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
                    className={`bg-surface-container-lowest border rounded-md p-gutter-md flex flex-wrap items-center justify-between gap-gutter-lg ${
                      status === 'outbid' ? 'border-error/40' : 'border-outline-variant'
                    }`}
                  >
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={status} />
                        <span className="text-xs text-on-surface-variant">{auction.category}</span>
                      </div>
                      <h2 className="font-title text-base font-semibold text-on-surface">
                        {auction.title}
                      </h2>
                      <p className="text-xs text-on-surface-variant">
                        Ends in{' '}
                        <CountdownTimer
                          endTime={auction.endTime}
                          className={status === 'outbid' ? 'text-error' : 'text-primary'}
                        />
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-gutter-xl">
                      <div className="text-right">
                        <span className="block text-xs text-on-surface-variant">Your Bid</span>
                        <span className="font-mono text-sm font-medium text-on-surface tabular-nums">
                          {formatINR(yourBid)}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="block text-xs text-on-surface-variant">Highest Bid</span>
                        <span
                          className={`font-mono text-sm font-medium tabular-nums ${
                            status === 'outbid' ? 'text-error' : 'text-primary'
                          }`}
                        >
                          {formatINR(highestBid)}
                        </span>
                      </div>
                      <Link
                        to={`/auctions/${auction.id}`}
                        className="inline-flex items-center justify-center bg-primary text-on-primary px-gutter-md py-2 rounded font-label text-xs font-semibold hover:bg-primary-container transition-colors"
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
                      {n.auctionId && (
                        <Link
                          to={`/auctions/${n.auctionId}`}
                          className="font-label text-xs font-semibold text-primary hover:underline shrink-0"
                        >
                          View Lot →
                        </Link>
                      )}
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
  )
}

export default BuyerDashboardPage