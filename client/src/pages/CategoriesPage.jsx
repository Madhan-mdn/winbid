import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { StaggerContainer, StaggerItem } from '../components/motion/MotionPrimitives'
import { fetchCategoryStats } from '../services/auctionService'
import { CATEGORIES } from '../utils/categories'
import { formatINR } from '../utils/formatCurrency'

function CategoriesPage() {
  const [stats, setStats] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isCurrent = true

    async function load() {
      try {
        setLoading(true)
        setError('')
        const rows = await fetchCategoryStats()
        if (isCurrent) setStats(rows)
      } catch (err) {
        if (isCurrent) {
          setError(err.response?.data?.message || 'Unable to load categories.')
        }
      } finally {
        if (isCurrent) setLoading(false)
      }
    }

    load()
    return () => {
      isCurrent = false
    }
  }, [])

  const statsByCategory = useMemo(() => {
    const map = new Map()
    for (const row of stats) {
      map.set(row.category, row)
    }
    return map
  }, [stats])

  const mergedCategories = useMemo(() => {
    const known = new Set(CATEGORIES.map((c) => c.name))
    const extras = stats
      .filter((row) => !known.has(row.category))
      .map((row) => ({
        name: row.category,
        description: 'Community-listed lots',
        icon: 'category',
      }))
    return [...CATEGORIES, ...extras]
  }, [stats])

  const totalLots = stats.reduce((sum, row) => sum + row.totalLots, 0)
  const totalLive = stats.reduce((sum, row) => sum + row.activeLots, 0)

  return (
    <div className="w-full min-w-0 overflow-x-clip">
      {/* Navy Directory Header */}
      <section className="bg-winbid-navy-gradient text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="block font-label text-xs font-bold text-accent uppercase tracking-wider mb-1">
              Marketplace Directory
            </span>
            <h1 className="font-headline text-3xl lg:text-[42px] font-extrabold tracking-tight text-white">
              Categories
            </h1>
            <p className="text-sm text-white/75 mt-1.5 max-w-prose">
              Explore curated departments filled with active, upcoming, and freshly listed items.
            </p>
          </div>

          <Link
            to="/auctions"
            className="inline-flex items-center justify-center gap-1.5 bg-accent text-navy-deep px-5 py-2.5 rounded-xl font-label text-sm font-bold hover:bg-accent-hover transition-colors"
          >
            <span>Explore All Auctions</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <div className="max-w-7xl w-full min-w-0 mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 flex flex-col gap-6 sm:gap-8">
        {!loading && !error && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-(--shadow-card) p-5">
              <span className="block text-xs text-on-surface-variant">Departments</span>
              <span className="font-numeric text-2xl font-bold text-navy-deep tabular-nums mt-1 block">
                {mergedCategories.length}
              </span>
            </div>
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-(--shadow-card) p-5">
              <span className="block text-xs text-on-surface-variant">Total Listed Lots</span>
              <span className="font-numeric text-2xl font-bold text-navy-deep tabular-nums mt-1 block">
                {totalLots}
              </span>
            </div>
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-(--shadow-card) p-5 col-span-2 sm:col-span-1">
              <span className="block text-xs text-on-surface-variant">Live Now</span>
              <span className="font-numeric text-2xl font-bold text-accent-hover tabular-nums mt-1 block">
                {totalLive}
              </span>
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="bg-error-container border border-error/30 text-on-error-container rounded-xl p-4 text-xs"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-16 text-center font-numeric text-xs text-on-surface-variant">
            Loading categories...
          </div>
        ) : (
          <StaggerContainer animateImmediately className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 w-full min-w-0">
            {mergedCategories.map((cat) => {
              const row = statsByCategory.get(cat.name) || {
                totalLots: 0,
                activeLots: 0,
                upcomingLots: 0,
                minPrice: 0,
                maxPrice: 0,
              }

              return (
                <StaggerItem key={cat.name} className="w-full min-w-0">
                <Link
                  to={`/auctions?category=${encodeURIComponent(cat.name)}`}
                  className="group h-full bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-(--shadow-card) p-6 flex flex-col justify-between gap-5 hover:border-primary/40 hover:-translate-y-0.5 hover:shadow-(--shadow-card-hover) transition-all"
                >
                  <div className="flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <span className="w-11 h-11 rounded-xl bg-primary text-accent flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                          {cat.icon}
                        </span>
                      </span>
                      <span className="font-numeric text-xs font-bold bg-surface px-2.5 py-1 rounded-full text-on-surface-variant tabular-nums">
                        {row.totalLots} {row.totalLots === 1 ? 'lot' : 'lots'}
                      </span>
                    </div>

                    <div>
                      <h2 className="font-headline text-lg font-bold text-navy-deep group-hover:text-accent-hover transition-colors">
                        {cat.name}
                      </h2>
                      <p className="text-xs text-on-surface-variant mt-1">
                        {cat.description}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-outline-variant flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-3 font-numeric tabular-nums text-on-surface-variant">
                      <span className={row.activeLots > 0 ? 'text-primary font-bold' : ''}>
                        {row.activeLots} live
                      </span>
                      <span>{row.upcomingLots} upcoming</span>
                    </div>

                    {row.totalLots > 0 ? (
                      <span className="font-numeric text-xs font-bold text-navy-deep tabular-nums">
                        From {formatINR(row.minPrice)}
                      </span>
                    ) : (
                      <span className="text-xs text-on-surface-variant">No lots yet</span>
                    )}
                  </div>
                </Link>
                </StaggerItem>
              )
            })}
          </StaggerContainer>
        )}
      </div>
    </div>
  )
}

export default CategoriesPage
