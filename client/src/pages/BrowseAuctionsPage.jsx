import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import AuctionCard from '../components/AuctionCard'
import { ALL_AUCTIONS, CATEGORIES } from '../utils/sampleAuctions'

const STATUS_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'live', label: 'Live' },
  { value: 'ending_soon', label: 'Ending Soon' },
  { value: 'upcoming', label: 'Upcoming' },
]

function BrowseAuctionsPage() {
  const [searchParams, setSearchParams] = useSearchParams()

  const query = searchParams.get('q') || ''
  const selectedCategory = searchParams.get('category') || 'all'
  const selectedStatus = searchParams.get('status') || 'all'
  const sortBy = searchParams.get('sort') || 'ending_soon'

  const updateParam = (key, value, defaultValue = 'all') => {
    const next = new URLSearchParams(searchParams)
    if (!value || value === defaultValue) {
      next.delete(key)
    } else {
      next.set(key, value)
    }
    setSearchParams(next)
  }

  const resetFilters = () => {
    setSearchParams({})
  }

  const filteredAuctions = useMemo(() => {
    const q = query.trim().toLowerCase()

    const list = ALL_AUCTIONS.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) {
        return false
      }
      if (selectedStatus !== 'all' && item.status !== selectedStatus) {
        return false
      }
      if (q) {
        const haystack = `${item.title} ${item.description || ''} ${item.category}`.toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })

    return [...list].sort((a, b) => {
      const priceA = a.currentHighestBid ?? a.startingPrice
      const priceB = b.currentHighestBid ?? b.startingPrice

      switch (sortBy) {
        case 'price_low':
          return priceA - priceB
        case 'price_high':
          return priceB - priceA
        case 'most_bids':
          return (b.bidCount || 0) - (a.bidCount || 0)
        case 'ending_soon':
        default:
          return new Date(a.endTime).getTime() - new Date(b.endTime).getTime()
      }
    })
  }, [query, selectedCategory, selectedStatus, sortBy])

  const hasActiveFilters =
    Boolean(query.trim()) || selectedCategory !== 'all' || selectedStatus !== 'all'

  return (
    <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg py-gutter-xl flex flex-col gap-gutter-xl">
      {/* Page Header */}
      <div className="border-b border-outline-variant pb-gutter-lg flex flex-wrap items-end justify-between gap-gutter-md">
        <div>
          <span className="block font-label text-xs font-semibold text-primary uppercase tracking-wider mb-1">
            Marketplace Catalog
          </span>
          <h1 className="font-headline text-3xl lg:text-[40px] lg:leading-[46px] font-semibold tracking-tight text-on-surface">
            Browse Auctions
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Showing {filteredAuctions.length}{' '}
            {filteredAuctions.length === 1 ? 'auction' : 'auctions'}
            {query.trim() ? ` matching "${query.trim()}"` : ''}
          </p>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="font-label text-xs font-semibold text-primary border border-outline-variant bg-surface-container-lowest px-3.5 py-2 rounded hover:border-primary transition-colors cursor-pointer"
          >
            Clear All Filters
          </button>
        )}
      </div>

      {/* Filter & Sort Controls */}
      <div className="bg-surface-container-low border border-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-md">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-md">
          {/* Keyword Filter */}
          <div className="md:col-span-5 relative flex items-center bg-surface-container-lowest border border-outline-variant rounded focus-within:border-primary focus-within:ring-1 focus-within:ring-primary">
            <span
              className="material-symbols-outlined text-on-surface-variant text-[20px] pl-3 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={query}
              onChange={(e) => updateParam('q', e.target.value, '')}
              placeholder="Filter by title, brand, or description..."
              aria-label="Filter auctions"
              className="w-full bg-transparent border-0 py-2 pl-2.5 pr-3 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none"
            />
          </div>

          {/* Category Dropdown */}
          <select
            value={selectedCategory}
            onChange={(e) => updateParam('category', e.target.value)}
            aria-label="Filter by category"
            className="md:col-span-4 bg-surface-container-lowest border border-outline-variant rounded px-3 py-2 text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
          >
            <option value="all">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat.name} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </select>

          {/* Sort Dropdown */}
          <select
            value={sortBy}
            onChange={(e) => updateParam('sort', e.target.value, 'ending_soon')}
            aria-label="Sort auctions"
            className="md:col-span-3 bg-surface-container-lowest border border-outline-variant rounded px-3 py-2 text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
          >
            <option value="ending_soon">Sort: Ending Soon</option>
            <option value="price_low">Sort: Price Low → High</option>
            <option value="price_high">Sort: Price High → Low</option>
            <option value="most_bids">Sort: Most Bids</option>
          </select>
        </div>

        {/* Status Chips */}
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by status">
          {STATUS_FILTERS.map((filter) => {
            const active = selectedStatus === filter.value
            return (
              <button
                key={filter.value}
                type="button"
                onClick={() => updateParam('status', filter.value)}
                className={`px-3.5 py-1.5 rounded-full font-label text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary text-on-primary border border-primary'
                    : 'bg-surface-container-lowest text-on-surface border border-outline-variant hover:border-outline'
                }`}
              >
                {filter.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Results Grid or Empty State */}
      {filteredAuctions.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
          {filteredAuctions.map((auction) => (
            <AuctionCard key={auction.id} auction={auction} />
          ))}
        </div>
      ) : (
        <div className="bg-surface-container-low border border-outline-variant rounded-md p-gutter-xl text-center flex flex-col items-center gap-3">
          <span
            className="material-symbols-outlined text-on-surface-variant text-[36px]"
            aria-hidden="true"
          >
            search_off
          </span>
          <h2 className="font-title text-base font-semibold text-on-surface">
            No matching auctions found
          </h2>
          <p className="text-xs text-on-surface-variant max-w-md">
            Try clearing your search term or switching back to all categories and statuses.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="bg-primary text-on-primary px-gutter-md py-2 rounded font-label text-xs font-semibold hover:bg-primary-container transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      )}
    </div>
  )
}

export default BrowseAuctionsPage