import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import {
  FadeIn,
  ImageReveal,
  Reveal,
  StaggerContainer,
  StaggerItem,
} from '../components/motion/MotionPrimitives'
import {
  ArrowRight,
  Award,
  Clock,
  Gavel,
  Image as ImageIcon,
  ShieldCheck,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react'
import HeroFeaturedAuction from '../components/home/HeroFeaturedAuction'
import TopAuctionsCarousel from '../components/home/TopAuctionsCarousel'
import LiveActivityFeed from '../components/home/LiveActivityFeed'
import AuctionCard from '../components/AuctionCard'
import RollingCountdown from '../components/RollingCountdown'
import { AuctionGridSkeleton } from '../components/LoadingSkeleton'
import { fetchAuctions, fetchCategoryStats } from '../services/auctionService'
import { fetchRecentActivity } from '../services/bidService'
import { fetchMyWatchlist } from '../services/dashboardService'
import { connectSocket } from '../services/socket'
import { CATEGORIES } from '../utils/categories'
import { formatINR } from '../utils/formatCurrency'

const CATEGORY_GRADIENTS = [
  'from-primary to-navy-deep',
  'from-[#1E3E66] to-[#142D4E]',
  'from-[#2A3F5B] to-[#0B1D33]',
  'from-[#142D4E] to-[#23395B]',
  'from-[#0B1D33] to-[#1E3E66]',
  'from-[#1C3554] to-[#0B1D33]',
]

const HOW_IT_WORKS_STEPS = [
  {
    number: '01',
    icon: ShieldCheck,
    title: 'Discover Curated Lots',
    description:
      'Inspect crisp multi-angle photography, condition details, and transparent bid histories before placing your offer.',
  },
  {
    number: '02',
    icon: Zap,
    title: 'Bid With Confidence',
    description:
      'Enter bids effortlessly with clear increments, live updates, and instant alerts whenever someone challenges your lead.',
  },
  {
    number: '03',
    icon: Trophy,
    title: 'Win & Celebrate',
    description:
      'When the countdown ends, the highest bidder claims the win automatically and tracks every result in their dashboard.',
  },
]

function HomePage() {
  const user = useSelector((state) => state.auth.user)
  const token = useSelector((state) => state.auth.token)

  const [endingSoonList, setEndingSoonList] = useState([])
  const [recentList, setRecentList] = useState([])
  const [popularList, setPopularList] = useState([])
  const [completedList, setCompletedList] = useState([])
  const [categoryStats, setCategoryStats] = useState([])
  const [activity, setActivity] = useState([])
  const [watchedIds, setWatchedIds] = useState(new Set())
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isCurrent = true

    async function loadHome() {
      try {
        const [endingRes, recentRes, popularRes, completedRes, cats, recentBids] =
          await Promise.all([
            fetchAuctions({ sort: 'ending_soon', limit: 6 }),
            fetchAuctions({ sort: 'newest', limit: 6 }),
            fetchAuctions({ sort: 'most_bids', limit: 8 }),
            fetchAuctions({ status: 'completed', limit: 3 }),
            fetchCategoryStats(),
            fetchRecentActivity(8),
          ])

        if (!isCurrent) return
        setEndingSoonList(endingRes.auctions)
        setRecentList(recentRes.auctions)
        setPopularList(popularRes.auctions)
        setCompletedList(completedRes.auctions)
        setCategoryStats(cats)
        setActivity(recentBids)
      } catch {
        // Gracefully render empty states if API is unreachable
      } finally {
        if (isCurrent) setLoading(false)
      }
    }

    loadHome()
    return () => {
      isCurrent = false
    }
  }, [])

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

  // Real-time activity stream
  useEffect(() => {
    const socket = connectSocket(token)
    const handleActivity = (payload) => {
      setActivity((prev) => {
        if (prev.some((entry) => entry.id === payload.id)) return prev
        return [payload, ...prev].slice(0, 8)
      })
    }
    socket.on('activity:bid', handleActivity)
    return () => {
      socket.off('activity:bid', handleActivity)
    }
  }, [token])

  const handleWatchlistChange = useCallback((auctionId, saved) => {
    setWatchedIds((prev) => {
      const next = new Set(prev)
      if (saved) next.add(auctionId)
      else next.delete(auctionId)
      return next
    })
  }, [])

  const featuredAuctions = useMemo(() => {
    const pool = [...popularList, ...endingSoonList]
    const seen = new Set()
    return pool
      .filter((a) => {
        if (!a || a.status === 'completed' || a.status === 'cancelled') return false
        if (seen.has(a.id)) return false
        seen.add(a.id)
        return true
      })
      .slice(0, 4)
  }, [popularList, endingSoonList])

  const endingSoonOnly = useMemo(
    () =>
      endingSoonList
        .filter((a) => a.status !== 'completed' && a.status !== 'cancelled')
        .slice(0, 3),
    [endingSoonList]
  )

  const recentSpotlight = recentList[0] || null
  const recentSideItems = recentList.slice(1, 5)

  const statsMap = useMemo(() => {
    const map = new Map()
    for (const row of categoryStats) map.set(row.category, row)
    return map
  }, [categoryStats])

  const activeSellers = useMemo(() => {
    const sellerMap = new Map()
    for (const lot of [...popularList, ...recentList, ...endingSoonList]) {
      if (!lot?.seller?.id) continue
      const existing = sellerMap.get(lot.seller.id) || {
        id: lot.seller.id,
        fullName: lot.seller.fullName,
        lots: 0,
        bids: 0,
        seenIds: new Set(),
      }
      if (!existing.seenIds.has(lot.id)) {
        existing.seenIds.add(lot.id)
        existing.lots += 1
        existing.bids += lot.bidCount || 0
      }
      sellerMap.set(lot.seller.id, existing)
    }
    return Array.from(sellerMap.values()).slice(0, 4)
  }, [popularList, recentList, endingSoonList])

  return (
    <div>
      {/* A. Featured Auction Hero (Midnight/Rich Navy) */}
      <HeroFeaturedAuction auctions={featuredAuctions} loading={loading} />

      {/* B. Top Auctions React Slick Carousel (Soft Ivory) */}
      {popularList.length > 0 && (
        <TopAuctionsCarousel
          auctions={popularList}
          watchedIds={user ? watchedIds : new Set()}
          onWatchlistChange={handleWatchlistChange}
        />
      )}

      {/* C. Ending Soon Section (Warm Neutral Tint + Urgent Card Treatment) */}
      <section className="py-14 lg:py-16 bg-surface-container-low border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <span className="inline-flex items-center gap-1.5 font-label text-xs font-bold text-error uppercase tracking-wider mb-1">
                <Clock size={14} aria-hidden="true" />
                Closing Soon
              </span>
              <h2 className="font-headline text-2xl sm:text-3xl font-extrabold tracking-tight text-navy-deep">
                Ending Soon — Place Your Bid
              </h2>
              <FadeIn delay={0.08}>
                <p className="text-sm text-on-surface-variant mt-1">
                  Final hours and minutes on these sought-after listings.
                </p>
              </FadeIn>
            </div>

            <Link
              to="/auctions?sort=ending_soon"
              className="inline-flex items-center gap-1.5 font-label text-sm font-bold text-primary hover:text-accent-hover transition-colors"
            >
              <span>See all ending soon</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </Reveal>

          {loading ? (
            <AuctionGridSkeleton count={3} />
          ) : endingSoonOnly.length > 0 ? (
            <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {endingSoonOnly.map((auction) => (
                <StaggerItem key={auction.id}>
                  <AuctionCard
                    auction={auction}
                    variant="ending_soon"
                    isWatchedInitial={user ? watchedIds.has(auction.id) : false}
                    onWatchlistChange={handleWatchlistChange}
                  />
                </StaggerItem>
              ))}
            </StaggerContainer>
          ) : (
            <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-10 text-center flex flex-col items-center gap-2">
              <Clock size={28} className="text-on-surface-variant" aria-hidden="true" />
              <p className="text-sm font-semibold text-navy-deep">
                No active auctions closing right now
              </p>
              <Link
                to="/seller/create-auction"
                className="text-xs font-bold text-accent-hover hover:underline"
              >
                Publish the first lot →
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* D. Editorial Recently Added Section (Crisp White Contrast Band) */}
      <section className="py-14 lg:py-16 bg-surface-container-lowest border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 font-label text-xs font-bold text-accent-hover uppercase tracking-wider mb-1">
                <Sparkles size={14} aria-hidden="true" />
                New Arrivals
              </span>
              <h2 className="font-headline text-2xl sm:text-3xl font-extrabold tracking-tight text-navy-deep">
                Recently Added
              </h2>
              <FadeIn delay={0.08}>
                <p className="text-sm text-on-surface-variant mt-1">
                  Fresh listings just added to the WinBid marketplace — be among the first to bid.
                </p>
              </FadeIn>
            </div>

            <Link
              to="/auctions?sort=newest"
              className="inline-flex items-center gap-1.5 font-label text-sm font-bold text-primary hover:text-accent-hover transition-colors"
            >
              <span>See All</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </Reveal>

          {loading ? (
            <AuctionGridSkeleton count={3} />
          ) : recentSpotlight ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Left Editorial Spotlight Card */}
              <ImageReveal className="lg:col-span-6 flex">
                <Link
                  to={`/auctions/${recentSpotlight.id}`}
                  className="group w-full bg-surface rounded-2xl border border-outline-variant overflow-hidden flex flex-col justify-between shadow-(--shadow-card) [@media(hover:hover)]:hover:shadow-(--shadow-card-hover) [@media(hover:hover)]:hover:border-primary/35 transition-all"
                >
                <div className="relative aspect-[16/10] sm:aspect-[16/11] bg-surface-container-low overflow-hidden">
                  {recentSpotlight.imageUrl ? (
                    <img
                      src={recentSpotlight.imageUrl}
                      alt={recentSpotlight.title}
                      loading="lazy"
                      className="w-full h-full object-contain object-center p-2 transition-transform duration-500 [@media(hover:hover)]:group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-on-surface-variant">
                      <ImageIcon size={36} aria-hidden="true" />
                    </div>
                  )}
                  <span className="absolute top-4 left-4 bg-accent text-navy-deep font-label text-[11px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full shadow-sm">
                    New Arrival
                  </span>
                </div>

                <div className="p-4 sm:p-6 flex flex-col gap-2.5 sm:gap-3 flex-1 justify-between">
                  <div>
                    <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                      {recentSpotlight.category} · {recentSpotlight.itemCondition}
                    </span>
                    <h3 className="font-headline text-lg sm:text-2xl font-extrabold text-navy-deep mt-1 group-hover:text-accent-hover transition-colors leading-snug">
                      {recentSpotlight.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-on-surface-variant mt-1.5 sm:mt-2 line-clamp-2 leading-relaxed">
                      {recentSpotlight.description}
                    </p>
                  </div>

                  <div className="pt-3 sm:pt-4 border-t border-outline-variant flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
                    <div>
                      <span className="block text-[10px] sm:text-[11px] text-on-surface-variant">
                        {recentSpotlight.currentHighestBid !== null ? 'Current bid' : 'Starting bid'}
                      </span>
                      <span className="font-numeric text-lg sm:text-xl font-bold text-primary tabular-nums">
                        {formatINR(recentSpotlight.currentHighestBid ?? recentSpotlight.startingPrice)}
                      </span>
                    </div>

                    {recentSpotlight.status === 'active' && recentSpotlight.endTime ? (
                      <RollingCountdown endTime={recentSpotlight.endTime} size="sm" />
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-primary">
                        <span>Preview Lot</span>
                        <ArrowRight size={14} aria-hidden="true" />
                      </span>
                    )}
                  </div>
                </div>
              </Link>
              </ImageReveal>

              {/* Right Stacked Horizontal New Arrivals */}
              <StaggerContainer className="lg:col-span-6 flex flex-col gap-4 justify-between">
                {recentSideItems.map((item) => {
                  const hasBids = item.currentHighestBid !== null
                  const price = hasBids ? item.currentHighestBid : item.startingPrice
                  const isActive = item.status === 'active' && item.endTime
                  return (
                    <StaggerItem key={item.id}>
                    <Link
                      to={`/auctions/${item.id}`}
                      className="group bg-surface rounded-2xl border border-outline-variant p-3 sm:p-3.5 flex items-center gap-3 sm:gap-4 shadow-(--shadow-card) [@media(hover:hover)]:hover:bg-surface-container-low [@media(hover:hover)]:hover:border-primary/35 [@media(hover:hover)]:hover:translate-x-0.5 transition-all"
                    >
                      <div className="w-20 h-20 sm:w-28 sm:h-24 rounded-xl overflow-hidden bg-surface-container-low shrink-0">
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.title}
                            loading="lazy"
                            className="w-full h-full object-contain object-center p-1 transition-transform duration-300 [@media(hover:hover)]:group-hover:scale-105"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-on-surface-variant">
                            <ImageIcon size={22} aria-hidden="true" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 flex flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider bg-secondary-container text-primary px-2 py-0.5 rounded-full">
                            Just Listed
                          </span>
                          <span className="text-[11px] text-on-surface-variant truncate">
                            {item.category}
                          </span>
                        </div>

                        <h3 className="font-headline text-sm sm:text-[15px] font-bold text-navy-deep truncate group-hover:text-accent-hover transition-colors">
                          {item.title}
                        </h3>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <span className="font-numeric text-sm font-bold text-primary tabular-nums">
                            {formatINR(price)}
                          </span>

                          {isActive ? (
                            <RollingCountdown endTime={item.endTime} size="sm" />
                          ) : (
                            <span className="text-[11px] font-semibold text-on-surface-variant">
                              {item.status === 'upcoming' ? 'Opens soon' : 'Ended'}
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>
                    </StaggerItem>
                  )
                })}
              </StaggerContainer>
            </div>
          ) : (
            <div className="bg-surface border border-outline-variant rounded-2xl p-10 text-center text-xs text-on-surface-variant">
              No auctions listed yet.
            </div>
          )}
        </div>
      </section>

      {/* E. Live Auction Activity (Full-Width Rich Navy Timeline Band) */}
      <LiveActivityFeed activity={activity} loading={loading} />

      {/* F. Explore Categories (Soft Ivory Band) */}
      <section className="py-14 lg:py-16 border-b border-outline-variant bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <span className="block font-label text-xs font-bold text-primary uppercase tracking-wider mb-1">
                Marketplace Directory
              </span>
              <h2 className="font-headline text-2xl sm:text-3xl font-extrabold tracking-tight text-navy-deep">
                Explore Categories
              </h2>
            </div>
            <Link
              to="/categories"
              className="inline-flex items-center gap-1.5 font-label text-sm font-bold text-primary hover:text-accent-hover transition-colors"
            >
              <span>All categories</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </Reveal>

          <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {CATEGORIES.map((category, idx) => {
              const row = statsMap.get(category.name)
              const count = row ? row.totalLots : 0
              const grad = CATEGORY_GRADIENTS[idx % CATEGORY_GRADIENTS.length]
              return (
                <StaggerItem key={category.name}>
                <Link
                  to={`/auctions?category=${encodeURIComponent(category.name)}`}
                  className={`group h-full relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br ${grad} text-white shadow-(--shadow-card) transition-all duration-300 [@media(hover:hover)]:hover:-translate-y-1 [@media(hover:hover)]:hover:shadow-(--shadow-elevated) flex flex-col justify-between gap-6`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="w-11 h-11 rounded-xl bg-white/12 border border-white/15 flex items-center justify-center text-accent">
                      <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                        {category.icon}
                      </span>
                    </span>
                    <span className="font-numeric text-xs font-bold bg-white/12 px-2.5 py-1 rounded-full text-white/90">
                      {count} {count === 1 ? 'lot' : 'lots'}
                    </span>
                  </div>

                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <h3 className="font-headline text-lg font-bold text-white group-hover:text-accent transition-colors">
                        {category.name}
                      </h3>
                      <p className="text-xs text-white/70 mt-0.5">{category.description}</p>
                    </div>
                    <ArrowRight
                      size={18}
                      className="text-accent shrink-0 transition-transform duration-200 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
                </StaggerItem>
              )
            })}
          </StaggerContainer>
        </div>
      </section>

      {/* G. Recently Completed Auctions (Warm Neutral Band) */}
      {completedList.length > 0 && (
        <section className="py-14 border-b border-outline-variant bg-surface-container-low">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Reveal className="mb-8">
              <span className="inline-flex items-center gap-1.5 font-label text-xs font-bold text-primary uppercase tracking-wider mb-1">
                <Trophy size={14} className="text-accent-hover" aria-hidden="true" />
                Past Highlights
              </span>
              <h2 className="font-headline text-2xl sm:text-3xl font-extrabold tracking-tight text-navy-deep">
                Recently Completed Auctions
              </h2>
            </Reveal>

            <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {completedList.map((auction) => (
                <StaggerItem key={auction.id}>
                  <AuctionCard auction={auction} />
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </section>
      )}

      {/* Featured Sellers Strip (Crisp White Band) */}
      {activeSellers.length > 0 && (
        <section className="py-14 border-b border-outline-variant bg-surface-container-lowest">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Reveal className="mb-8">
              <span className="inline-flex items-center gap-1.5 font-label text-xs font-bold text-accent-hover uppercase tracking-wider mb-1">
                <Award size={14} aria-hidden="true" />
                Community
              </span>
              <h2 className="font-headline text-2xl sm:text-3xl font-extrabold tracking-tight text-navy-deep">
                Featured Sellers
              </h2>
            </Reveal>

            <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {activeSellers.map((seller) => (
                <StaggerItem key={seller.id}>
                <Link
                  to={`/auctions?sellerId=${seller.id}`}
                  className="bg-surface border border-outline-variant rounded-2xl p-5 shadow-(--shadow-card) hover:border-primary/40 hover:-translate-y-0.5 transition-all flex items-center gap-3.5"
                >
                  <div className="w-11 h-11 rounded-full bg-primary text-accent font-headline text-sm font-bold flex items-center justify-center shrink-0">
                    {seller.fullName
                      .trim()
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((p) => p[0]?.toUpperCase() || '')
                      .join('')}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-headline text-sm font-bold text-navy-deep truncate">
                      {seller.fullName}
                    </h3>
                    <p className="text-xs text-on-surface-variant font-numeric">
                      {seller.lots} active {seller.lots === 1 ? 'lot' : 'lots'} · {seller.bids} bids
                    </p>
                  </div>
                </Link>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </section>
      )}

      {/* How WinBid Works & Trust (Soft Ivory Band) */}
      <section className="py-14 lg:py-16 bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <Reveal className="lg:col-span-4 flex flex-col gap-3">
              <span className="inline-flex items-center gap-1.5 font-label text-xs font-bold text-accent-hover uppercase tracking-wider">
                <ShieldCheck size={14} aria-hidden="true" />
                Simple &amp; Transparent
              </span>
              <h2 className="font-headline text-2xl sm:text-3xl font-extrabold tracking-tight text-navy-deep">
                How WinBid Works
              </h2>
              <p className="text-sm text-on-surface-variant leading-relaxed">
                From discovery to the winning moment, every auction is built to be clear, exciting, and effortless.
              </p>
              <Link
                to="/how-it-works"
                className="self-start mt-1 inline-flex items-center gap-1.5 bg-primary text-white px-4 py-2.5 rounded-xl font-label text-xs font-bold hover:bg-navy-deep transition-colors"
              >
                <span>Learn More</span>
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </Reveal>

            <StaggerContainer className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-5">
              {HOW_IT_WORKS_STEPS.map((step) => {
                const Icon = step.icon
                return (
                  <StaggerItem key={step.number}>
                  <div className="h-full bg-surface-container-lowest border border-outline-variant rounded-2xl p-5 shadow-(--shadow-card) flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <span className="w-10 h-10 rounded-xl bg-accent-soft text-accent-hover flex items-center justify-center">
                        <Icon size={20} aria-hidden="true" />
                      </span>
                      <span className="font-numeric text-xs font-bold text-on-surface-variant">
                        {step.number}
                      </span>
                    </div>
                    <h3 className="font-headline text-base font-bold text-navy-deep">
                      {step.title}
                    </h3>
                    <p className="text-xs text-on-surface-variant leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                  </StaggerItem>
                )
              })}
            </StaggerContainer>
          </div>

          {/* CTA Banner */}
          <Reveal delay={0.08} className="mt-12 rounded-2xl bg-winbid-navy-gradient text-white p-8 lg:p-10 flex flex-wrap items-center justify-between gap-6 shadow-(--shadow-elevated)">
            <div className="max-w-xl">
              <h3 className="font-headline text-xl sm:text-2xl font-extrabold text-white">
                Have something worth competing for?
              </h3>
              <p className="text-sm text-white/75 mt-1">
                List your product in minutes, showcase great photos, and watch buyers compete for your item.
              </p>
            </div>
            <Link
              to="/auctions"
              className="inline-flex items-center gap-2 bg-accent text-navy-deep px-6 py-3 rounded-xl font-label text-sm font-bold hover:bg-accent-hover transition-colors shrink-0"
            >
              <Gavel size={17} aria-hidden="true" />
              <span>Explore Live Auctions</span>
            </Link>
          </Reveal>
        </div>
      </section>
    </div>
  )
}

export default HomePage
