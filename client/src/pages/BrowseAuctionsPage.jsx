import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { Search, SearchX, SlidersHorizontal } from 'lucide-react'
import AuctionCard from '../components/AuctionCard'
import { AuctionGridSkeleton } from '../components/LoadingSkeleton'
import { StaggerContainer, StaggerItem } from '../components/motion/MotionPrimitives'
import { fetchAuctions } from '../services/auctionService'
import { fetchMyWatchlist } from '../services/dashboardService'
import { CATEGORIES } from '../utils/categories'

const STATUS_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Live' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'completed', label: 'Ended' },
]

function BrowseAuctionsPage() {
  const user = useSelector((state) => state.auth.user)
  const [searchParams, setSearchParams] = useSearchParams()
  const [auctions, setAuctions] = useState([])
  const [watchedIds, setWatchedIds] = useState(new Set())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const query = searchParams.get('q') || ''
  const selectedCategory = searchParams.get('category') || 'all'
  const selectedStatus = searchParams.get('status') || 'all'
  const sortBy = searchParams.get('sort') || 'ending_soon'
  const sellerId = searchParams.get('sellerId') || ''

  useEffect(() => {
    let isCurrent = true

    async function loadAuctions() {
      try {
        setLoading(true)
        setError('')
        const result = await fetchAuctions({
          q: query.trim() || undefined,
          category: selectedCategory !== 'all' ? selectedCategory : undefined,
          status: selectedStatus !== 'all' ? selectedStatus : undefined,
          sellerId: sellerId || undefined,
          sort: sortBy,
          limit: 24,
        })
        if (isCurrent) {
          setAuctions(result.auctions)
        }
      } catch (err) {
        if (isCurrent) {
          setError(err.response?.data?.message || 'Unable to load auctions.')
        }
      } finally {
        if (isCurrent) {
          setLoading(false)
        }
      }
    }

    loadAuctions()
    return () => {
      isCurrent = false
    }
  }, [query, selectedCategory, selectedStatus, sortBy, sellerId])

  useEffect(() => {
    if (!user) return undefined
    let isCurrent = true
    fetchMyWatchlist()
      .then((items) => {
        if (isCurrent) {
          setWatchedIds(new Set(items.map((entry) => entry.auctionId)))
        }
      })
      .catch(() => {})
    return () => {
      isCurrent = false
    }
  }, [user])

  const handleWatchlistChange = useCallback((auctionId, saved) => {
    setWatchedIds((prev) => {
      const next = new Set(prev)
      if (saved) next.add(auctionId)
      else next.delete(auctionId)
      return next
    })
  }, [])

  const updateParam = (key, value, defaultValue = 'all') => {
    const next = new URLSearchParams(searchParams)
    if (!value || value === defaultValue) {
      next.delete(key)
    } else {
      next.set(key, value)
    }
    setSearchParams(next)
  }

  const resetFilters = () => setSearchParams({})

  const hasActiveFilters =
    Boolean(query.trim()) ||
    selectedCategory !== 'all' ||
    selectedStatus !== 'all' ||
    Boolean(sellerId)

  return (
    <div className="w-full min-w-0 overflow-x-clip">
      {/* Navy Catalog Header */}
      <section className="bg-winbid-navy-gradient text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 font-label text-xs font-bold text-accent uppercase tracking-wider mb-1">
              <SlidersHorizontal size={13} aria-hidden="true" />
              Marketplace Catalog
            </span>
            <h1 className="font-headline text-2xl sm:text-3xl lg:text-[42px] lg:leading-[48px] font-extrabold tracking-tight text-white">
              Auctions
            </h1>
            <p className="text-sm text-white/75 mt-1">
              {loading
                ? 'Loading auctions...'
                : `Showing ${auctions.length} ${auctions.length === 1 ? 'auction' : 'auctions'}${
                    query.trim() ? ` matching "${query.trim()}"` : ''
                  }${sellerId ? ` by seller #${sellerId}` : ''}`}
            </p>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="font-label text-xs font-bold text-navy-deep bg-accent px-4 py-2 rounded-xl hover:bg-accent-hover transition-colors cursor-pointer"
            >
              Clear All Filters
            </button>
          )}
        </div>
      </section>

      <div className="max-w-7xl w-full min-w-0 mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex flex-col gap-6 sm:gap-8">

      {/* Filter & Sort Controls */}
      <div className="w-full min-w-0 bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-(--shadow-card) p-3.5 sm:p-5 flex flex-col gap-3 sm:gap-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
          <div className="md:col-span-5 relative flex items-center bg-surface border border-outline-variant rounded-xl focus-within:border-primary focus-within:ring-2 focus-within:ring-accent/35">
            <Search
              size={18}
              className="text-on-surface-variant ml-3 shrink-0 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => updateParam('q', e.target.value, '')}
              placeholder="Filter by title, brand, or description..."
              aria-label="Filter auctions"
              className="w-full bg-transparent border-0 py-2.5 pl-2.5 pr-3 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none"
            />
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => updateParam('category', e.target.value)}
            aria-label="Filter by category"
            className="md:col-span-4 bg-surface border border-outline-variant rounded-xl px-3.5 py-2.5 text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-accent/35"
          >
            <option value="all">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat.name} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => updateParam('sort', e.target.value, 'ending_soon')}
            aria-label="Sort auctions"
            className="md:col-span-3 bg-surface border border-outline-variant rounded-xl px-3.5 py-2.5 text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-accent/35"
          >
            <option value="ending_soon">Sort: Ending Soon</option>
            <option value="newest">Sort: Newest</option>
            <option value="price_low">Sort: Price Low → High</option>
            <option value="price_high">Sort: Price High → Low</option>
            <option value="most_bids">Sort: Most Bids</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by status">
          {STATUS_FILTERS.map((filter) => {
            const active = selectedStatus === filter.value
            return (
              <button
                key={filter.value}
                type="button"
                onClick={() => updateParam('status', filter.value)}
                className={`px-4 py-1.5 rounded-full font-label text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary text-white border border-primary'
                    : 'bg-surface text-on-surface border border-outline-variant hover:border-primary/40'
                }`}
              >
                {filter.label}
              </button>
            )
          })}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="bg-error-container border border-error/30 text-on-error-container rounded-xl p-4 text-xs"
        >
          {error}
        </div>
      )}

      {loading ? (
        <AuctionGridSkeleton count={6} />
      ) : auctions.length > 0 ? (
        <StaggerContainer animateImmediately className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 items-stretch w-full min-w-0">
          {auctions.map((auction) => (
            <StaggerItem key={auction.id} className="w-full min-w-0">
              <AuctionCard
                auction={auction}
                isWatchedInitial={user ? watchedIds.has(auction.id) : false}
                onWatchlistChange={handleWatchlistChange}
              />
            </StaggerItem>
          ))}
        </StaggerContainer>
      ) : (
        <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-(--shadow-card) p-12 text-center flex flex-col items-center gap-3">
          <span className="w-14 h-14 rounded-2xl bg-surface flex items-center justify-center text-on-surface-variant">
            <SearchX size={28} aria-hidden="true" />
          </span>
          <h2 className="font-headline text-lg font-bold text-navy-deep">
            No matching auctions found
          </h2>
          <p className="text-xs text-on-surface-variant max-w-md">
            Try clearing your filters or create a new listing as a seller.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-1 bg-primary text-white px-5 py-2.5 rounded-xl font-label text-xs font-bold hover:bg-navy-deep transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      )}
      </div>
    </div>
  )
}

export default BrowseAuctionsPage
