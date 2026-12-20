import { Link } from 'react-router-dom'
import { ArrowRight, Flame, Gavel, Image as ImageIcon } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { Reveal } from '../motion/MotionPrimitives'
import StatusBadge from '../StatusBadge'
import { formatINR } from '../../utils/formatCurrency'

function formatRelativeTime(isoString) {
  if (!isoString) return ''
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(isoString).getTime()) / 1000))
  if (diffSec < 60) return 'Just now'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  const diffDay = Math.floor(diffHr / 24)
  return `${diffDay}d ago`
}

function LiveActivityFeed({ activity = [], loading = false }) {
  return (
    <section className="py-14 lg:py-16 bg-navy-deep text-white border-y border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <span className="inline-flex items-center gap-2 font-label text-xs font-bold text-accent uppercase tracking-wider mb-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
              Happening Now
            </span>
            <h2 className="font-headline text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Live Auction Activity
            </h2>
            <p className="text-sm text-white/65 mt-1">
              Recent bids placed across active WinBid listings.
            </p>
          </div>

          <Link
            to="/auctions?sort=most_bids"
            className="inline-flex items-center gap-1.5 font-label text-sm font-bold text-accent hover:text-white transition-colors"
          >
            <span>See active auctions</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </Reveal>

        {loading ? (
          <div className="py-10 text-center text-sm text-white/60">
            Loading recent marketplace activity...
          </div>
        ) : activity.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 divide-y md:divide-y-0 divide-white/10">
            <AnimatePresence initial={false}>
              {activity.slice(0, 6).map((item) => {
                const isHot = (item.auction?.bidCount || 0) >= 3
                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="py-4 border-b border-white/10 flex items-center gap-4 group"
                  >
                    {/* Product Thumbnail */}
                    <Link
                      to={`/auctions/${item.auction.id}`}
                      className="w-16 h-16 rounded-xl overflow-hidden bg-white/10 border border-white/15 shrink-0"
                    >
                      {item.auction.thumbnailUrl ? (
                        <img
                          src={item.auction.thumbnailUrl}
                          alt={item.auction.title}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-white/50">
                          <ImageIcon size={20} aria-hidden="true" />
                        </div>
                      )}
                    </Link>

                    {/* Details */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-0.5">
                        <StatusBadge
                          status={item.auction.status}
                          label={isHot ? 'Hot Lot' : null}
                        />
                        <span className="font-numeric text-[11px] text-white/55">
                          {formatRelativeTime(item.createdAt)}
                        </span>
                      </div>

                      <Link
                        to={`/auctions/${item.auction.id}`}
                        className="block font-headline text-sm font-bold text-white group-hover:text-accent transition-colors truncate"
                      >
                        {item.auction.title}
                      </Link>

                      <p className="text-xs text-white/70 mt-0.5 inline-flex items-center gap-1.5">
                        {isHot ? (
                          <Flame size={12} className="text-accent shrink-0" aria-hidden="true" />
                        ) : (
                          <Gavel size={12} className="text-white/50 shrink-0" aria-hidden="true" />
                        )}
                        <span className="truncate">
                          <strong className="text-white">{item.bidderFirstName}</strong> placed a new bid
                        </span>
                      </p>
                    </div>

                    {/* Current Bid Amount */}
                    <div className="text-right shrink-0">
                      <span className="block text-[10px] uppercase tracking-wider text-white/50">
                        Bid
                      </span>
                      <span className="font-numeric text-base font-bold text-accent tabular-nums">
                        {formatINR(item.amount)}
                      </span>
                    </div>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>
        ) : (
          <div className="py-12 text-center border border-white/10 rounded-2xl bg-white/5">
            <Gavel size={28} className="text-accent/70 mx-auto mb-2" aria-hidden="true" />
            <p className="text-sm text-white/75">
              No recent bids yet. Place the first bid on any live auction to start the action.
            </p>
          </div>
        )}
      </div>
    </section>
  )
}

export default LiveActivityFeed
