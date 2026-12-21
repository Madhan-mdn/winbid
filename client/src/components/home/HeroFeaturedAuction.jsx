import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useScroll, useTransform } from 'motion/react'
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Gavel,
  ShieldCheck,
  Zap,
} from 'lucide-react'
import RollingCountdown from '../RollingCountdown'
import StatusBadge from '../StatusBadge'
import { WINBID_EASE } from '../motion/motionConfig'
import { formatINR } from '../../utils/formatCurrency'

function HeroFeaturedAuction({ auctions = [], loading = false }) {
  const heroRef = useRef(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const total = auctions.length
  const safeIndex = total > 0 ? activeIndex % total : 0
  const current = total > 0 ? auctions[safeIndex] : null

  // Subtle GPU-composited parallax tied to hero scroll progress
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  })
  const glowY = useTransform(scrollYProgress, [0, 1], [0, 56])
  const imageY = useTransform(scrollYProgress, [0, 1], [0, 26])

  useEffect(() => {
    if (total <= 1 || isPaused) return undefined
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % total)
    }, 6500)
    return () => clearInterval(timer)
  }, [total, isPaused])

  const goPrev = () => setActiveIndex((prev) => (prev - 1 + total) % total)
  const goNext = () => setActiveIndex((prev) => (prev + 1) % total)

  return (
    <section
      ref={heroRef}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative overflow-hidden bg-winbid-hero-animated text-white border-b border-white/10"
    >
      {/* Subtle parallax ambient glow */}
      <motion.div
        style={{ y: glowY }}
        className="pointer-events-none hidden md:block absolute -top-32 -right-32 w-[480px] h-[480px] rounded-full bg-accent/12 blur-3xl will-change-transform"
        aria-hidden="true"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 lg:py-16">
        <div className="grid grid-cols-12 gap-5 sm:gap-7 lg:gap-12 items-center min-w-0">
          {/* Copy Column: Below image on mobile, Left column on desktop */}
          <div className="col-span-12 lg:col-span-6 order-2 lg:order-1 flex flex-col gap-3.5 sm:gap-5 min-w-0">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: WINBID_EASE }}
              className="inline-flex items-center gap-2 self-start max-w-full bg-white/10 border border-white/15 px-2.5 sm:px-3 py-1 rounded-full"
            >
              <span className="w-2 h-2 rounded-full bg-accent animate-pulse shrink-0" aria-hidden="true" />
              <span className="font-label text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-accent truncate">
                {current ? `Featured Lot #${current.id} · ${current.category}` : 'Live Online Marketplace'}
              </span>
            </motion.div>

            {current ? (
              <AnimatePresence mode="wait">
                <motion.div
                  key={current.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.34, ease: WINBID_EASE }}
                  className="flex flex-col gap-3 sm:gap-4 min-w-0"
                >
                  <motion.h1
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: 0.04, ease: WINBID_EASE }}
                    className="font-headline text-2xl leading-tight sm:text-4xl lg:text-[46px] lg:leading-[52px] font-extrabold tracking-tight text-white break-words"
                  >
                    {current.title}
                  </motion.h1>

                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.42, delay: 0.12, ease: WINBID_EASE }}
                    className="text-xs sm:text-base text-white/75 max-w-xl leading-relaxed line-clamp-2"
                  >
                    {current.description}
                  </motion.p>

                  {/* Pricing Strip */}
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.38, delay: 0.16, ease: WINBID_EASE }}
                    className="flex flex-wrap items-end gap-4 sm:gap-6 pt-0.5 sm:pt-1"
                  >
                    <div>
                      <span className="block text-[11px] sm:text-xs font-medium text-white/60">
                        {current.currentHighestBid !== null
                          ? `Current Highest Bid (${current.bidCount} ${current.bidCount === 1 ? 'bid' : 'bids'})`
                          : 'Starting Bid'}
                      </span>
                      <span className="font-numeric text-2xl sm:text-4xl font-bold text-accent tabular-nums tracking-tight">
                        {formatINR(current.currentHighestBid ?? current.startingPrice)}
                      </span>
                    </div>

                    <div className="pb-0.5 sm:pb-1">
                      <span className="block text-[11px] sm:text-xs font-medium text-white/60">
                        Starting Price
                      </span>
                      <span className="font-numeric text-sm sm:text-base font-semibold text-white/85 tabular-nums">
                        {formatINR(current.startingPrice)}
                      </span>
                    </div>
                  </motion.div>

                  {/* Rolling Countdown */}
                  {current.endTime && current.status !== 'completed' && current.status !== 'cancelled' && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.4, delay: 0.2, ease: WINBID_EASE }}
                      className="pt-0.5 sm:pt-1 flex flex-col gap-1.5 sm:gap-2 min-w-0"
                    >
                      <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-white/60">
                        {current.status === 'upcoming' ? 'Auction Opens Soon · Closes In' : 'Time Remaining'}
                      </span>
                      <RollingCountdown endTime={current.endTime} size="lg" variant="featured" />
                    </motion.div>
                  )}

                  {/* Actions */}
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.38, delay: 0.24, ease: WINBID_EASE }}
                    className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 pt-1 sm:pt-2"
                  >
                    <motion.div whileTap={{ scale: 0.97 }} className="min-w-0">
                      <Link
                        to={`/auctions/${current.id}`}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 sm:gap-2 bg-accent text-navy-deep px-3.5 sm:px-6 py-2.5 sm:py-3 rounded-xl font-label text-xs sm:text-sm font-bold hover:bg-accent-hover transition-colors shadow-sm whitespace-nowrap"
                      >
                        <Gavel size={15} aria-hidden="true" />
                        <span>{current.status === 'upcoming' ? 'Preview Lot' : 'Bid Now'}</span>
                      </Link>
                    </motion.div>
                    <motion.div whileTap={{ scale: 0.97 }} className="min-w-0">
                      <Link
                        to={`/auctions/${current.id}`}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 sm:gap-2 bg-white/10 text-white border border-white/20 px-3.5 sm:px-5 py-2.5 sm:py-3 rounded-xl font-label text-xs sm:text-sm font-semibold hover:bg-white/18 transition-colors whitespace-nowrap"
                      >
                        <span>View Auction</span>
                        <ArrowRight size={15} aria-hidden="true" />
                      </Link>
                    </motion.div>
                  </motion.div>
                </motion.div>
              </AnimatePresence>
            ) : (
              <div className="flex flex-col gap-3 sm:gap-4 min-w-0">
                <h1 className="font-headline text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
                  Bid smarter on curated timed auctions.
                </h1>
                <p className="text-sm sm:text-base text-white/75 max-w-xl leading-relaxed">
                  {loading
                    ? 'Loading featured live auctions...'
                    : 'Discover verified electronics, cameras, mechanical watches, and collectibles with real-time bidding.'}
                </p>
                <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1 sm:pt-2">
                  <Link
                    to="/auctions"
                    className="inline-flex items-center gap-2 bg-accent text-navy-deep px-5 sm:px-6 py-2.5 sm:py-3 rounded-xl font-label text-xs sm:text-sm font-bold hover:bg-accent-hover transition-colors"
                  >
                    <span>Auctions</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                  <Link
                    to="/seller/create-auction"
                    className="inline-flex items-center bg-white/10 border border-white/20 text-white px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl font-label text-xs sm:text-sm font-semibold hover:bg-white/18 transition-colors"
                  >
                    Start Selling
                  </Link>
                </div>
              </div>
            )}

            {/* Benefit Micro-Bar (wraps cleanly on narrow mobile, 3 columns from sm+) */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.45, delay: 0.3, ease: WINBID_EASE }}
              className="flex flex-wrap gap-x-4 gap-y-2.5 sm:grid sm:grid-cols-3 sm:gap-4 pt-4 sm:pt-5 mt-1 sm:mt-2 border-t border-white/15 min-w-0"
            >
              <div className="flex items-start gap-1.5 sm:gap-2 min-w-0">
                <Zap size={14} className="text-accent shrink-0 mt-0.5" aria-hidden="true" />
                <div className="min-w-0">
                  <span className="block font-numeric text-[11px] sm:text-xs font-bold text-white">Live Bidding</span>
                  <span className="text-[10px] sm:text-[11px] text-white/65">Instant updates</span>
                </div>
              </div>
              <div className="flex items-start gap-1.5 sm:gap-2 min-w-0">
                <ShieldCheck size={14} className="text-accent shrink-0 mt-0.5" aria-hidden="true" />
                <div className="min-w-0">
                  <span className="block font-numeric text-[11px] sm:text-xs font-bold text-white">Bid Confidently</span>
                  <span className="text-[10px] sm:text-[11px] text-white/65">Fair &amp; transparent</span>
                </div>
              </div>
              <div className="flex items-start gap-1.5 sm:gap-2 min-w-0">
                <Clock size={14} className="text-accent shrink-0 mt-0.5" aria-hidden="true" />
                <div className="min-w-0">
                  <span className="block font-numeric text-[11px] sm:text-xs font-bold text-white">Timed Auctions</span>
                  <span className="text-[10px] sm:text-[11px] text-white/65">Clear closing times</span>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Product Image Column: Top on mobile, Right column on desktop */}
          <motion.div
            style={{ y: imageY }}
            className="col-span-12 lg:col-span-6 order-1 lg:order-2 will-change-transform min-w-0"
          >
            <div className="relative min-w-0">
              <div className="relative aspect-[16/10] sm:aspect-[4/3] w-full rounded-xl sm:rounded-2xl overflow-hidden border border-white/20 bg-navy-deep shadow-(--shadow-elevated)">
                {current?.imageUrl ? (
                  <AnimatePresence mode="wait">
                    <motion.img
                      key={current.id}
                      src={current.imageUrl}
                      alt={current.title}
                      initial={{ opacity: 0.25, clipPath: 'inset(4% 0% 0% 0%)', scale: 1.05 }}
                      animate={{ opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', scale: 1 }}
                      exit={{ opacity: 0.2 }}
                      transition={{ duration: 0.55, ease: WINBID_EASE }}
                      className="w-full h-full object-contain object-center p-2"
                    />
                  </AnimatePresence>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-white/60">
                    <Gavel size={40} className="text-accent/70" aria-hidden="true" />
                    <span className="text-xs sm:text-sm font-medium">
                      {loading ? 'Loading featured lot...' : 'No active photo uploaded'}
                    </span>
                  </div>
                )}

                {current && (
                  <div className="absolute top-3 left-3 sm:top-4 sm:left-4">
                    <StatusBadge
                      status={current.displayStatus || current.status}
                      label={current.status === 'active' ? 'Featured Live' : null}
                    />
                  </div>
                )}

                {current && (
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy-deep/90 via-navy-deep/40 to-transparent p-3.5 sm:p-5 flex items-end justify-between gap-2.5 sm:gap-3">
                    <div className="min-w-0">
                      <span className="block text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-accent">
                        {current.itemCondition}
                      </span>
                      <span className="text-[11px] sm:text-xs text-white/85 truncate block">
                        Listed by {current.seller?.fullName || 'WinBid Seller'}
                      </span>
                    </div>
                    <span className="font-numeric text-[11px] sm:text-xs font-bold bg-white/15 backdrop-blur-xs border border-white/20 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-white shrink-0">
                      {current.bidCount} {current.bidCount === 1 ? 'bid' : 'bids'}
                    </span>
                  </div>
                )}
              </div>

              {total > 1 && (
                <div className="mt-2.5 sm:mt-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-1.5 sm:gap-2" role="tablist" aria-label="Featured auctions">
                    {auctions.map((item, idx) => (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={idx === safeIndex}
                        aria-label={`Show featured auction ${idx + 1}: ${item.title}`}
                        onClick={() => setActiveIndex(idx)}
                        className={`h-1.5 sm:h-2 rounded-full transition-all cursor-pointer ${
                          idx === safeIndex
                            ? 'w-6 sm:w-8 bg-accent'
                            : 'w-1.5 sm:w-2 bg-white/30 hover:bg-white/60'
                        }`}
                      />
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.92 }}
                      onClick={goPrev}
                      aria-label="Previous featured auction"
                      className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white/10 border border-white/20 text-white flex items-center justify-center hover:bg-accent hover:text-navy-deep hover:border-accent transition-colors cursor-pointer"
                    >
                      <ChevronLeft size={16} aria-hidden="true" />
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.92 }}
                      onClick={goNext}
                      aria-label="Next featured auction"
                      className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white/10 border border-white/20 text-white flex items-center justify-center hover:bg-accent hover:text-navy-deep hover:border-accent transition-colors cursor-pointer"
                    >
                      <ChevronRight size={16} aria-hidden="true" />
                    </motion.button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}

export default HeroFeaturedAuction
