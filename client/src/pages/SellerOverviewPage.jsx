import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import StatCard from '../components/StatCard'
import StatusBadge from '../components/StatusBadge'
import { fetchAuctions } from '../services/auctionService'
import { formatINR } from '../utils/formatCurrency'

const STATUS_TABS = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Live' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'completed', label: 'Completed' },
]

function SellerOverviewPage() {
  const user = useSelector((state) => state.auth.user)
  const [listings, setListings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    let isCurrent = true

    async function load() {
      if (!user?.id) return
      try {
        setLoading(true)
        setError('')
        const { auctions } = await fetchAuctions({ sellerId: user.id, limit: 50 })
        if (isCurrent) setListings(auctions)
      } catch (err) {
        if (isCurrent) {
          setError(err.response?.data?.message || 'Unable to load your listings.')
        }
      } finally {
        if (isCurrent) setLoading(false)
      }
    }

    load()
    return () => {
      isCurrent = false
    }
  }, [user])

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return listings.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false
      if (q && !item.title.toLowerCase().includes(q)) return false
      return true
    })
  }, [listings, statusFilter, searchQuery])

  const liveCount = listings.filter((l) => l.status === 'active').length
  const totalBids = listings.reduce((sum, l) => sum + l.bidCount, 0)
  const completedSales = listings
    .filter((l) => l.status === 'completed' && l.currentHighestBid !== null)
    .reduce((sum, l) => sum + l.currentHighestBid, 0)

  return (
    <div className="flex flex-col gap-gutter-xl">
      <div className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-3xl lg:text-[40px] lg:leading-[46px] font-semibold tracking-tight text-on-surface">
            Seller Overview
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Monitor active lots, incoming bids, and completed sales across your listings.
          </p>
        </div>

        <Link
          to="/seller/create-auction"
          className="inline-flex items-center gap-1.5 bg-primary text-on-primary px-gutter-md py-2.5 rounded font-label text-sm font-semibold hover:bg-primary-container transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            add
          </span>
          <span>Create Auction</span>
        </Link>
      </div>

      {error && (
        <div role="alert" className="bg-error-container border border-error/30 text-on-error-container rounded-md p-gutter-md text-xs">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        <StatCard label="Live Auctions" value={liveCount} tone="primary" hint="Open for bids" />
        <StatCard label="Total Bids" value={totalBids} hint={`Across ${listings.length} listings`} />
        <StatCard label="Completed Sales" value={formatINR(completedSales)} hint="Winning bid total" />
        <StatCard
          label="Upcoming"
          value={listings.filter((l) => l.status === 'upcoming').length}
          hint="Scheduled to open"
        />
      </div>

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
          <span
            className="material-symbols-outlined text-on-surface-variant text-[18px] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by listing title..."
            aria-label="Filter listings"
            className="w-full bg-surface-container-lowest border border-outline-variant rounded pl-9 pr-3 py-2 text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>
      </div>

      {loading ? (
        <div className="py-section-sm text-center font-mono text-xs text-on-surface-variant">
          Loading your listings...
        </div>
      ) : filteredListings.length > 0 ? (
        <div className="bg-surface-container-lowest border border-outline-variant rounded-md overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant">
                <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant">Listing</th>
                <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant">Status</th>
                <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant">Current / Start</th>
                <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant">Bids</th>
                <th className="py-3 px-gutter-md font-label text-xs font-semibold text-on-surface-variant text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filteredListings.map((item) => (
                <tr key={item.id} className="hover:bg-surface-container-low/50 transition-colors">
                  <td className="py-3.5 px-gutter-md">
                    <p className="font-title text-sm font-semibold text-on-surface">{item.title}</p>
                    <p className="text-xs text-on-surface-variant">{item.category}</p>
                  </td>
                  <td className="py-3.5 px-gutter-md">
                    <StatusBadge status={item.displayStatus || item.status} />
                  </td>
                  <td className="py-3.5 px-gutter-md font-mono text-xs font-medium text-on-surface tabular-nums">
                    {formatINR(item.currentHighestBid ?? item.startingPrice)}
                  </td>
                  <td className="py-3.5 px-gutter-md font-mono text-xs text-on-surface-variant tabular-nums">
                    {item.bidCount}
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
          No listings found. Create your first auction to get started!
        </div>
      )}
    </div>
  )
}

export default SellerOverviewPage