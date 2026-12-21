import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { Plus, Search } from 'lucide-react'
import StatCard from '../components/StatCard'
import StatusBadge from '../components/StatusBadge'
import RollingCountdown from '../components/RollingCountdown'
import { StaggerContainer, StaggerItem } from '../components/motion/MotionPrimitives'
import { cancelAuction, fetchMyAuctions } from '../services/auctionService'
import { connectSocket } from '../services/socket'
import { formatINR } from '../utils/formatCurrency'

const STATUS_TABS = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Live' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
]

const DEFAULT_STATS = {
  totalListings: 0,
  liveCount: 0,
  upcomingCount: 0,
  completedCount: 0,
  cancelledCount: 0,
  totalBids: 0,
  completedSales: 0,
}

function SellerOverviewPage({ mode = 'overview' }) {
  const isAuctionsPage = mode === 'auctions'
  const user = useSelector((state) => state.auth.user)
  const token = useSelector((state) => state.auth.token)
  const [listings, setListings] = useState([])
  const [stats, setStats] = useState(DEFAULT_STATS)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [cancellingId, setCancellingId] = useState(null)

  const loadListings = useCallback(
    async ({ silent = false } = {}) => {
      if (!user?.id) return
      try {
        if (!silent) setLoading(true)
        setError('')
        const res = await fetchMyAuctions({
          status: statusFilter,
          limit: 50,
        })
        setListings(res.auctions)
        if (res.stats) {
          setStats(res.stats)
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load your listings.')
      } finally {
        if (!silent) setLoading(false)
      }
    },
    [user?.id, statusFilter]
  )

  useEffect(() => {
    if (!user?.id) return undefined
    let isCurrent = true

    async function loadFiltered() {
      try {
        setLoading(true)
        setError('')
        const res = await fetchMyAuctions({
          status: statusFilter,
          limit: 50,
        })
        if (!isCurrent) return
        setListings(res.auctions)
        if (res.stats) {
          setStats(res.stats)
        }
      } catch (err) {
        if (isCurrent) {
          setError(err.response?.data?.message || 'Unable to load your listings.')
        }
      } finally {
        if (isCurrent) setLoading(false)
      }
    }

    loadFiltered()
    return () => {
      isCurrent = false
    }
  }, [user?.id, statusFilter])

  useEffect(() => {
    if (!token) return undefined
    const socket = connectSocket(token)
    const refresh = () => loadListings({ silent: true })

    socket.on('notification:new', refresh)
    socket.on('auction:ended', refresh)

    return () => {
      socket.off('notification:new', refresh)
      socket.off('auction:ended', refresh)
    }
  }, [token, loadListings])

  const handleCancel = async (item) => {
    if (!window.confirm(`Cancel "${item.title}"? This cannot be undone.`)) return
    try {
      setCancellingId(item.id)
      setError('')
      await cancelAuction(item.id)
      await loadListings({ silent: true })
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to cancel auction.')
    } finally {
      setCancellingId(null)
    }
  }

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return listings
    return listings.filter((item) => item.title.toLowerCase().includes(q))
  }, [listings, searchQuery])

  return (
    <div className="flex flex-col gap-8">
      <div className="rounded-2xl bg-winbid-navy-gradient text-white p-6 lg:p-8 shadow-(--shadow-elevated) flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="block font-label text-xs font-bold text-accent uppercase tracking-wider mb-1">
            {isAuctionsPage ? 'Seller Inventory' : 'Seller Workspace'}
          </span>
          <h1 className="font-headline text-3xl lg:text-[36px] font-extrabold tracking-tight text-white">
            {isAuctionsPage ? 'Seller Auctions' : 'Seller Overview'}
          </h1>
          <p className="text-sm text-white/75 mt-1">
            {isAuctionsPage
              ? 'Filter, inspect, edit, and manage all of your auction listings.'
              : 'Monitor active lots, incoming bids, and completed sales across your listings.'}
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
        <div role="alert" className="bg-error-container border border-error/30 text-on-error-container rounded-md p-gutter-md text-xs">
          {error}
        </div>
      )}

      {!isAuctionsPage && (
        <StaggerContainer animateImmediately className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
          <StaggerItem>
            <StatCard label="Live Auctions" value={stats.liveCount} tone="primary" hint="Open for bids" />
          </StaggerItem>
          <StaggerItem>
            <StatCard label="Total Bids" value={stats.totalBids} hint={`Across ${stats.totalListings} listings`} />
          </StaggerItem>
          <StaggerItem>
            <StatCard label="Completed Sales" value={formatINR(stats.completedSales)} hint="Winning bid total" />
          </StaggerItem>
          <StaggerItem>
            <StatCard
              label="Upcoming"
              value={stats.upcomingCount}
              hint="Scheduled to open"
            />
          </StaggerItem>
        </StaggerContainer>
      )}

      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter listings by status">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={`px-3.5 py-1.5 rounded font-label text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary text-on-primary border border-primary'
                    : 'bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            size={16}
            className="text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by listing title..."
            aria-label="Filter listings"
            className="w-full bg-surface-container-lowest border border-outline-variant rounded-xl pl-9 pr-3 py-2 text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary focus:ring-2 focus:ring-accent/35"
          />
        </div>
      </div>

      {loading ? (
        <div className="py-section-sm text-center font-mono text-xs text-on-surface-variant">
          Loading your listings...
        </div>
      ) : filteredListings.length > 0 ? (
        <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-(--shadow-card) overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant">
                <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant">Listing</th>
                <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant">Status</th>
                <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant">Time Left</th>
                <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant">Current / Start</th>
                <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant">Bids</th>
                <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant">Winner</th>
                <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filteredListings.map((item) => {
                const canEdit = item.status !== 'completed' && item.status !== 'cancelled'
                const canCancel = canEdit && item.bidCount === 0
                return (
                  <tr key={item.id} className="hover:bg-surface/60 transition-colors">
                    <td className="py-3.5 px-gutter-md">
                      <div className="flex items-center gap-3">
                        {item.imageUrl && (
                          <img
                            src={item.imageUrl}
                            alt=""
                            className="w-11 h-11 rounded-lg object-cover border border-outline-variant shrink-0"
                          />
                        )}
                        <div>
                          <p className="font-headline text-sm font-bold text-navy-deep">{item.title}</p>
                          <p className="text-xs text-on-surface-variant">{item.category}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-gutter-md">
                      <StatusBadge status={item.displayStatus || item.status} />
                    </td>
                    <td className="py-3.5 px-gutter-md">
                      {item.status === 'active' && item.endTime ? (
                        <RollingCountdown
                          endTime={item.endTime}
                          size="sm"
                          variant={item.displayStatus === 'ending_soon' ? 'urgent' : 'default'}
                        />
                      ) : (
                        <span className="text-xs text-on-surface-variant">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-gutter-md font-mono text-xs font-medium text-on-surface tabular-nums">
                      {formatINR(item.currentHighestBid ?? item.startingPrice)}
                    </td>
                    <td className="py-3.5 px-gutter-md font-mono text-xs text-on-surface-variant tabular-nums">
                      {item.bidCount}
                    </td>
                    <td className="py-3.5 px-gutter-md text-xs text-on-surface-variant">
                      {item.status === 'completed'
                        ? item.winner?.fullName || 'No bids'
                        : '—'}
                    </td>
                    <td className="py-3.5 px-gutter-md">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          to={`/auctions/${item.id}`}
                          className="inline-flex items-center justify-center bg-surface-container-lowest border border-outline-variant text-on-surface px-2.5 py-1.5 rounded font-label text-xs font-semibold hover:border-primary hover:text-primary transition-colors"
                        >
                          View
                        </Link>
                        {canEdit && (
                          <Link
                            to={`/seller/auctions/${item.id}/edit`}
                            className="inline-flex items-center justify-center bg-surface-container-lowest border border-outline-variant text-on-surface px-2.5 py-1.5 rounded font-label text-xs font-semibold hover:border-primary hover:text-primary transition-colors"
                          >
                            Edit
                          </Link>
                        )}
                        {canCancel && (
                          <button
                            type="button"
                            disabled={cancellingId === item.id}
                            onClick={() => handleCancel(item)}
                            className="inline-flex items-center justify-center bg-surface-container-lowest border border-error/40 text-error px-2.5 py-1.5 rounded font-label text-xs font-semibold hover:bg-error-container disabled:opacity-50 transition-colors cursor-pointer disabled:cursor-not-allowed"
                          >
                            {cancellingId === item.id ? 'Cancelling...' : 'Cancel'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-surface-container-low border border-outline-variant rounded-md p-gutter-xl text-center text-xs text-on-surface-variant">
          {stats.totalListings === 0
            ? 'No listings found. Create your first auction to get started!'
            : 'No listings match the selected filter.'}
        </div>
      )}
    </div>
  )
}

export default SellerOverviewPage